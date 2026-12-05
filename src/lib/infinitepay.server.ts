import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { isConfirmedPayment, safeCheckoutUrl, type PaymentReference } from './infinitepay';
import { z } from 'zod';

export async function infinitepayRequest(path: 'links' | 'payment_check', body: unknown) {
  const key = process.env['INFINITEPAY_API_KEY'];
  const handle = process.env['INFINITEPAY_HANDLE'];
  if (!key || !handle) throw new Error('Pagamento não configurado.');
  const response = await fetch(`https://api.checkout.infinitepay.io/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': key },
    body: JSON.stringify({ handle, ...(body as Record<string, unknown>) }),
    signal: AbortSignal.timeout(15000),
    redirect: 'manual',
  });
  if (!response.ok) throw new Error('A InfinitePay não respondeu. Tente novamente.');
  return response.json() as Promise<unknown>;
}

export async function createPaymentLink(input: {
  orderId: string; description: string; amountCents: number; origin: string; email?: string;
}) {
  const result = await infinitepayRequest('links', {
    order_nsu: input.orderId,
    items: [{ description: input.description, price: input.amountCents, quantity: 1 }],
    redirect_url: `${input.origin}/pagamento-concluido?order_nsu=${input.orderId}`,
    webhook_url: `${input.origin}/api/public/infinitepay-webhook`,
    options: { single_payment: true, valid_until: new Date(Date.now() + 24 * 3600 * 1000).toISOString() },
    ...(input.email ? { customer: { email: input.email } } : {}),
  });
  const parsed = z.object({ url: z.string() }).safeParse(result);
  const url = parsed.success ? safeCheckoutUrl(parsed.data.url) : null;
  if (!url) throw new Error('Não foi possível gerar um link seguro de pagamento.');
  return url;
}

export async function confirmPayment(reference: PaymentReference, ownerId?: string) {
  const { data: order, error } = await supabaseAdmin.from('payment_orders')
    .select('id,user_id,amount_cents,status,benefit_expires_at,transaction_nsu,invoice_slug')
    .eq('id', reference.orderId).maybeSingle();
  if (error) throw new Error('Não foi possível consultar o pedido.');
  if (!order || (ownerId && order.user_id !== ownerId)) throw new Error('Pedido não encontrado.');
  if (order.status === 'paid') {
    if (order.transaction_nsu !== reference.transactionNsu || order.invoice_slug !== reference.slug)
      throw new Error('Identificadores do pagamento não conferem.');
    return { status: 'paid' as const, expiresAt: order.benefit_expires_at };
  }
  const result = await infinitepayRequest('payment_check', {
    order_nsu: reference.orderId, transaction_nsu: reference.transactionNsu, slug: reference.slug,
  });
  if (!isConfirmedPayment(result, order.amount_cents)) return { status: 'pending' as const, expiresAt: null };
  const { data, error: fulfillError } = await supabaseAdmin.rpc('fulfill_infinitepay_order', {
    p_order_id: order.id, p_transaction_nsu: reference.transactionNsu,
    p_invoice_slug: reference.slug, p_amount_cents: order.amount_cents,
  });
  const receipt = z.object({ ok: z.literal(true), expires_at: z.string().nullable() }).safeParse(data);
  if (fulfillError || !receipt.success) throw new Error('Pagamento recebido; a liberação será tentada novamente.');
  return { status: 'paid' as const, expiresAt: receipt.data.expires_at };
}