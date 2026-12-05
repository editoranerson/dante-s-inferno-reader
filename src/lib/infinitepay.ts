import { z } from 'zod';
import { getPlanInfo } from '@/lib/plans';

export const paidPlanSchema = z.enum(['dante_plus', 'dante_premium', 'dante_premium_plus']);
export const paymentReferenceSchema = z.object({
  orderId: z.string().uuid(),
  transactionNsu: z.string().min(1).max(200),
  slug: z.string().min(1).max(200),
});
export type PaymentReference = z.infer<typeof paymentReferenceSchema>;
export const paymentCheckSchema = z.object({
  success: z.boolean(),
  paid: z.boolean(),
  amount: z.number().int().nonnegative().optional(),
});

export function planPriceCents(plan: z.infer<typeof paidPlanSchema>) {
  return Math.round(getPlanInfo(plan).price * 100);
}

export function isConfirmedPayment(value: unknown, amountCents: number) {
  const result = paymentCheckSchema.safeParse(value);
  return result.success && result.data.success && result.data.paid && result.data.amount === amountCents;
}

export function safeCheckoutUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      (url.hostname === 'infinitepay.io' || url.hostname.endsWith('.infinitepay.io'))
      ? url.href : null;
  } catch { return null; }
}