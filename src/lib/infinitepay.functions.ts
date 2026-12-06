import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { paidPlanSchema, paymentReferenceSchema, planPriceCents } from './infinitepay';
import { getPlanInfo } from './plans';

export const createInfinitepayCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ plan: paidPlanSchema }))
  .handler(async ({ data, context }) => {
    try {
      // Ordinary profile reads stay under the caller's RLS.
      const { data: profile, error: profileError } = await context.supabase.from('profiles')
        .select('id').eq('id', context.userId).maybeSingle();
      if (profileError || !profile) return { error: 'Complete seu perfil antes de comprar.', url: null };
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { createPaymentLink } = await import('./infinitepay.server');
      const amountCents = planPriceCents(data.plan);
      const { data: order, error } = await supabaseAdmin.from('payment_orders')
        .insert({ user_id: context.userId, plan: data.plan, amount_cents: amountCents })
        .select('id').single();
      if (error || !order) return { error: 'Não foi possível registrar o pedido.', url: null };
      const email = typeof context.claims.email === 'string' ? context.claims.email : undefined;
      const url = await createPaymentLink({ orderId: order.id, amountCents,
        description: `${getPlanInfo(data.plan).name} — 30 dias`,
        origin: new URL(getRequest().url).origin, ...(email ? { email } : {}),
      });
      const { error: saveError } = await supabaseAdmin.from('payment_orders').update({ checkout_url: url }).eq('id', order.id);
      if (saveError) return { error: 'Não foi possível salvar o link. Tente novamente.', url: null };
      return { url, error: null };
    } catch (err) { console.error('[infinitepay] checkout failed', err); return { error: 'Não foi possível iniciar o pagamento. Tente novamente.', url: null }; }
  });

export const checkInfinitepayPayment = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(paymentReferenceSchema)
  .handler(async ({ data, context }) => {
    // Verify ownership with RLS before privileged verification/fulfillment.
    const { data: order, error } = await context.supabase.from('payment_orders')
      .select('id,shop_item_id,shop_snapshot,dantes_amount,credits_amount,plan').eq('id', data.orderId).eq('user_id', context.userId).maybeSingle();
    if (error || !order) return { status: 'error' as const, expiresAt: null, receipt: null, error: 'Pedido não encontrado.' };
    try {
      const { confirmPayment } = await import('./infinitepay.server');
      const result = await confirmPayment(data, context.userId);
      const snapshot = z.object({ name: z.string(), file_url: z.string().nullable(), reward_type: z.string() }).safeParse(order.shop_snapshot);
      return { ...result, error: null, receipt: result.status === 'paid' ? {
        name: snapshot.success ? snapshot.data.name : 'Compra do Dante',
        dantes: order.dantes_amount, credits: order.credits_amount,
        fileUrl: snapshot.success && snapshot.data.reward_type === 'file' ? snapshot.data.file_url : null,
        isShop: !!order.shop_item_id, hasPlan: !!order.plan,
      } : null };
    } catch { return { status: 'error' as const, expiresAt: null, receipt: null, error: 'Não foi possível confirmar agora. Tente novamente.' }; }
  });

export const createShopItemCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ itemId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: profile, error: profileError } = await context.supabase.from('profiles')
      .select('id').eq('id', context.userId).maybeSingle();
    if (profileError || !profile) return { error: 'Complete seu perfil antes de comprar.', url: null };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    let orderId: string | null = null;
    try {
      const { data: orderData, error } = await supabaseAdmin.rpc('create_shop_payment_order', {
        p_user_id: context.userId, p_item_id: data.itemId,
      });
      const parsed = z.object({ id: z.string().uuid(), amount_cents: z.number().int().positive(), name: z.string() }).safeParse(orderData);
      if (error || !parsed.success) return { error: 'Item indisponível ou sem estoque. Atualize a loja.', url: null };
      const order = parsed.data;
      orderId = order.id;
      const { createPaymentLink } = await import('./infinitepay.server');
      const email = typeof context.claims.email === 'string' ? context.claims.email : undefined;
      const url = await createPaymentLink({ orderId: order.id, amountCents: order.amount_cents,
        description: order.name.slice(0, 120), origin: new URL(getRequest().url).origin,
        ...(email ? { email } : {}),
      });
      // A generated link may already accept payment: retain its reservation even if saving fails.
      orderId = null;
      await supabaseAdmin.from('payment_orders').update({ checkout_url: url }).eq('id', order.id);
      return { url, error: null };
    } catch (err) {
      console.error('[infinitepay] shop checkout failed', err);
      if (orderId) await supabaseAdmin.rpc('cancel_unlinked_shop_order', { p_order_id: orderId });
      return { error: 'Não foi possível iniciar o pagamento. Tente novamente.', url: null };
    }
  });
async function loadBuyerContext(userId: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const [profileRes, offersRes, ordersRes, refRes] = await Promise.all([
    supabaseAdmin.from('profiles').select('id,created_at,plan,plan_expires_at').eq('id', userId).maybeSingle(),
    supabaseAdmin.from('payment_offers').select('*').eq('is_active', true).order('sort_order').order('price_cents'),
    supabaseAdmin.from('payment_orders').select('offer_id').eq('user_id', userId).eq('status', 'paid').not('offer_id', 'is', null),
    supabaseAdmin.from('affiliate_referrals').select('ambassador_id').eq('referred_id', userId).order('created_at').limit(1).maybeSingle(),
  ]);
  if (profileRes.error || !profileRes.data || offersRes.error || ordersRes.error) throw new Error('load');
  const profile = profileRes.data;
  const paidCountByOffer: Record<string, number> = {};
  for (const o of ordersRes.data ?? []) if (o.offer_id) paidCountByOffer[o.offer_id] = (paidCountByOffer[o.offer_id] ?? 0) + 1;
  let ambassadorId: string | null = null;
  let discountPercent = 0;
  if (refRes.data?.ambassador_id) {
    const { data: rule } = await supabaseAdmin.from('affiliate_custom_rules')
      .select('discount_percent').eq('ambassador_id', refRes.data.ambassador_id).maybeSingle();
    ambassadorId = refRes.data.ambassador_id;
    discountPercent = rule?.discount_percent ?? 0;
  }
  const hasActivePlan = profile.plan !== 'free' && !!profile.plan_expires_at && new Date(profile.plan_expires_at) > new Date();
  const { isOfferEligible } = await import('./offers');
  const buyer = { userId, createdAt: profile.created_at, hasActivePlan, paidCountByOffer };
  const offers = (offersRes.data ?? []).filter((o) => isOfferEligible(o, buyer));
  return { offers, ambassadorId, discountPercent };
}

export const listMyOffers = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      const { applyDiscount } = await import('./offers');
      const { offers, discountPercent } = await loadBuyerContext(context.userId);
      return {
        error: null,
        offers: offers.map((o) => {
          const d = applyDiscount(o.price_cents, discountPercent);
          return { id: o.id, name: o.name, description: o.description, badge_text: o.badge_text,
            plan: o.plan, dantes_amount: o.dantes_amount, credits_amount: o.credits_amount,
            price_cents: o.price_cents, final_cents: d.finalCents, discount_pct: d.pct, expires_at: o.expires_at };
        }),
      };
    } catch { return { error: 'Não foi possível carregar as ofertas.', offers: [] }; }
  });

export const createOfferCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ offerId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    try {
      const { applyDiscount } = await import('./offers');
      const { offers, ambassadorId, discountPercent } = await loadBuyerContext(context.userId);
      const offer = offers.find((o) => o.id === data.offerId);
      if (!offer) return { error: 'Esta oferta não está disponível para sua conta.', url: null };
      const d = applyDiscount(offer.price_cents, discountPercent);
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { createPaymentLink } = await import('./infinitepay.server');
      const { data: order, error } = await supabaseAdmin.from('payment_orders').insert({
        user_id: context.userId, offer_id: offer.id, plan: offer.plan,
        amount_cents: d.finalCents, original_amount_cents: offer.price_cents, discount_cents: d.discountCents,
        dantes_amount: offer.dantes_amount, credits_amount: offer.credits_amount,
        ambassador_id: ambassadorId,
      }).select('id').single();
      if (error || !order) return { error: 'Não foi possível registrar o pedido.', url: null };
      const email = typeof context.claims.email === 'string' ? context.claims.email : undefined;
      const url = await createPaymentLink({ orderId: order.id, amountCents: d.finalCents,
        description: offer.name.slice(0, 120),
        origin: new URL(getRequest().url).origin, ...(email ? { email } : {}),
      });
      const { error: saveError } = await supabaseAdmin.from('payment_orders').update({ checkout_url: url }).eq('id', order.id);
      if (saveError) return { error: 'Não foi possível salvar o link. Tente novamente.', url: null };
      return { url, error: null };
    } catch (err) { console.error('[infinitepay] checkout failed', err); return { error: 'Não foi possível iniciar o pagamento. Tente novamente.', url: null }; }
  });
