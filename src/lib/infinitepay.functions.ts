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
    } catch { return { error: 'Não foi possível iniciar o pagamento. Tente novamente.', url: null }; }
  });

export const checkInfinitepayPayment = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(paymentReferenceSchema)
  .handler(async ({ data, context }) => {
    // Verify ownership with RLS before privileged verification/fulfillment.
    const { data: order, error } = await context.supabase.from('payment_orders')
      .select('id').eq('id', data.orderId).eq('user_id', context.userId).maybeSingle();
    if (error || !order) return { status: 'error' as const, expiresAt: null, error: 'Pedido não encontrado.' };
    try {
      const { confirmPayment } = await import('./infinitepay.server');
      return { ...await confirmPayment(data, context.userId), error: null };
    } catch { return { status: 'error' as const, expiresAt: null, error: 'Não foi possível confirmar agora. Tente novamente.' }; }
  });