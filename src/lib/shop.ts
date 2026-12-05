import { z } from 'zod';

export const purchaseModeSchema = z.enum(['dantes', 'money', 'both']);
export type PurchaseMode = z.infer<typeof purchaseModeSchema>;
export const rewardTypeSchema = z.enum(['giftcard', 'file', 'card', 'credits', 'dantes', 'combo']);
export type ShopRewardType = z.infer<typeof rewardTypeSchema>;
const quantity = z.number().int().min(0).max(2147483647);

export function allowsDantes(mode: PurchaseMode) { return mode === 'dantes' || mode === 'both'; }
export function allowsMoney(mode: PurchaseMode) { return mode === 'money' || mode === 'both'; }
export function packageBenefits(item: { reward_type: ShopRewardType; dantes_amount: number; credits_amount: number }) {
  return {
    dantes: item.reward_type === 'dantes' || item.reward_type === 'combo' ? item.dantes_amount : 0,
    credits: item.reward_type === 'credits' || item.reward_type === 'combo' ? item.credits_amount : 0,
  };
}

export const shopItemSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(150),
  description: z.string().max(5000),
  reward_type: rewardTypeSchema, purchase_mode: purchaseModeSchema,
  price_dantes: quantity, price_cents: quantity, dantes_amount: quantity,
  credits_amount: quantity, credits_validity_days: quantity,
  stock: z.number().int().min(-1).max(2147483647), is_active: z.boolean(),
  file_url: z.string(), card_id: z.string().uuid().nullable(),
}).superRefine((item, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
  if (allowsDantes(item.purchase_mode) && item.price_dantes < 1) issue('price_dantes', 'Informe o preço em Dantes.');
  if (allowsMoney(item.purchase_mode) && item.price_cents < 100) issue('price_cents', 'O preço mínimo é R$ 1,00.');
  const benefits = packageBenefits(item);
  if (['dantes', 'combo'].includes(item.reward_type) && benefits.dantes < 1) issue('dantes_amount', 'Informe a quantidade de Dantes.');
  if (['credits', 'combo'].includes(item.reward_type) && benefits.credits < 1) issue('credits_amount', 'Informe a quantidade de créditos.');
  if (item.reward_type === 'card' && !item.card_id) issue('card_id', 'Selecione uma carta.');
  if (item.reward_type === 'file' && !z.string().url().safeParse(item.file_url).success) issue('file_url', 'Informe uma URL válida para o arquivo.');
});