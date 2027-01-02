import { z } from 'zod';

export const campaignSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000),
  destination_url: z.string().url().refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch { return false; }
  }, 'Informe um link HTTPS sem credenciais.'),
  reward_dantes: z.number().int().min(1).max(10000),
  min_seconds: z.number().int().min(5).max(3600),
  recurrence_hours: z.number().min(0.1).max(8760),
  max_per_user: z.number().int().positive().nullable(),
  max_total: z.number().int().positive().nullable(),
  advertiser_authorized: z.boolean(),
  active: z.boolean(),
}).refine((value) => !value.active || value.advertiser_authorized, {
  message: 'Confirme a autorização do anunciante antes de ativar.', path: ['advertiser_authorized'],
});
export type CampaignDraft = z.infer<typeof campaignSchema>;
export type VisitCampaign = CampaignDraft & { id: string };
export interface RewardVisit {
  id: string; campaign_id: string; destination_url: string; reward_dantes: number;
  started_at: string; eligible_at: string; expires_at: string; claimed_at: string | null; claim_count?: number;
}
export interface VisitResult {
  ok: boolean; error?: string; visit?: RewardVisit; reward_dantes?: number; already_claimed?: boolean;
}
export const rewardErrors: Record<string, string> = {
  inactive: 'Esta campanha está pausada.', cooldown: 'Aguarde o intervalo desta campanha.',
  limit: 'O limite de recompensas desta campanha foi atingido.', expired: 'Esta visita expirou. Inicie uma nova.',
  too_early: 'O tempo mínimo ainda não terminou.', not_found: 'Visita não encontrada.',
};
export function campaignAvailability(c: VisitCampaign, visits: RewardVisit[], now: number) {
  const claimed = visits.filter((v) => v.campaign_id === c.id && v.claimed_at);
  if (c.max_per_user !== null && Math.max(claimed.length, ...claimed.map((v) => v.claim_count ?? 0)) >= c.max_per_user) return { allowed: false, label: 'Limite pessoal atingido' };
  const last = Math.max(0, ...claimed.map((v) => Date.parse(v.claimed_at!)));
  const next = last + c.recurrence_hours * 3600000;
  if (last && next > now) return { allowed: false, label: `Disponível em ${Math.ceil((next - now) / 60000)} min` };
  return { allowed: c.active && c.advertiser_authorized, label: 'Visitar anunciante' };
}
export function visitSecondsRemaining(v: RewardVisit, now: number) {
  return Math.max(0, Math.ceil((Date.parse(v.eligible_at) - now) / 1000));
}
export const VIGNETTE_ROUTES = new Set(['home', 'personagens', 'album', 'biblioteca', 'biblioteca_cap', 'chatstorys', 'chatstory', 'chatstory_cap', 'minijogos']);
export function vignetteAllowed(route: string, plan: string, admin: boolean, consent: string | null) {
  return VIGNETTE_ROUTES.has(route) && plan === 'free' && !admin && consent === 'accepted';
}