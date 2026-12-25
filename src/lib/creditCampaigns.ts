import { z } from 'zod';

export const campaignSchema = z.object({
  name: z.string().trim().min(1).max(120),
  credits: z.number().int().positive().max(1000000),
  starts_at: z.string().datetime(), ends_at: z.string().datetime(),
  ambassador_code: z.string().trim().max(100).nullable(),
}).refine(v => Date.parse(v.ends_at) > Date.parse(v.starts_at), 'O término precisa ser posterior ao início.');
export const campaignBalancesSchema = z.array(z.object({
  id: z.string().uuid(), name: z.string(), remaining: z.number().int().nonnegative(), expires_at: z.string(),
}));
export type CampaignBalance = z.infer<typeof campaignBalancesSchema>[number];
export function activeCampaignBalance(balances: CampaignBalance[], now: number) {
  const active = balances.filter(b => b.remaining > 0 && Date.parse(b.expires_at) > now)
    .sort((a,b) => Date.parse(a.expires_at) - Date.parse(b.expires_at));
  return { total: active.reduce((sum,b) => sum + b.remaining, 0), nextExpiry: active[0]?.expires_at ?? null };
}
// Campaign forms always use Brasília, independently of the administrator's device timezone.
export function campaignDateToISO(value: string) { return new Date(`${value}:00-03:00`).toISOString(); }
