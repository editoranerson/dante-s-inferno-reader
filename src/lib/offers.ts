// Regras puras de ofertas: elegibilidade e desconto de embaixador.
export type OfferAudience = 'all' | 'new_users' | 'veterans' | 'no_plan' | 'has_plan' | 'specific_users';

export const AUDIENCE_LABELS: Record<OfferAudience, string> = {
  all: 'Todos os usuários',
  new_users: 'Novos usuários (até X dias de cadastro)',
  veterans: 'Veteranos (a partir de X dias de cadastro)',
  no_plan: 'Quem não tem passe ativo',
  has_plan: 'Quem tem passe ativo',
  specific_users: 'Usuários específicos',
};

export interface OfferRule {
  id: string;
  is_active: boolean;
  expires_at: string | null;
  target_audience: string;
  target_min_days: number | null;
  target_max_days: number | null;
  target_user_ids: string[] | null;
  max_purchases_per_user: number | null;
}

export interface BuyerFacts {
  userId: string;
  createdAt: string;
  hasActivePlan: boolean;
  paidCountByOffer: Record<string, number>;
}

const DAY = 86_400_000;

export function accountAgeDays(createdAt: string, now: Date) {
  return Math.floor((now.getTime() - new Date(createdAt).getTime()) / DAY);
}

export function isOfferEligible(offer: OfferRule, buyer: BuyerFacts, now = new Date()): boolean {
  if (!offer.is_active) return false;
  if (offer.expires_at && new Date(offer.expires_at) <= now) return false;
  const age = accountAgeDays(buyer.createdAt, now);
  if (offer.target_min_days != null && age < offer.target_min_days) return false;
  if (offer.target_max_days != null && age > offer.target_max_days) return false;
  const bought = buyer.paidCountByOffer[offer.id] ?? 0;
  if (offer.max_purchases_per_user != null && bought >= offer.max_purchases_per_user) return false;
  switch (offer.target_audience) {
    case 'all': case 'new_users': case 'veterans': return true;
    case 'no_plan': return !buyer.hasActivePlan;
    case 'has_plan': return buyer.hasActivePlan;
    case 'specific_users': return (offer.target_user_ids ?? []).includes(buyer.userId);
    default: return false;
  }
}

/** Desconto do embaixador limitado a 0–90%; preço final nunca abaixo de R$ 1,00. */
export function applyDiscount(priceCents: number, discountPercent: number | null | undefined) {
  const pct = Math.min(90, Math.max(0, Math.floor(discountPercent ?? 0)));
  const final = Math.max(100, Math.round(priceCents * (100 - pct) / 100));
  return { pct: final === priceCents ? 0 : pct, finalCents: final, discountCents: priceCents - final };
}

export function formatBRL(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
