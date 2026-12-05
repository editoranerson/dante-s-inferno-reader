import { describe, it, expect } from 'vitest';
import { isOfferEligible, applyDiscount, type OfferRule, type BuyerFacts } from '@/lib/offers';

const now = new Date('2026-12-05T12:00:00Z');
const base: OfferRule = { id: 'o1', is_active: true, expires_at: null, target_audience: 'all',
  target_min_days: null, target_max_days: null, target_user_ids: null, max_purchases_per_user: null };
const buyer: BuyerFacts = { userId: 'u1', createdAt: '2026-11-25T12:00:00Z', hasActivePlan: false, paidCountByOffer: {} };

describe('elegibilidade de ofertas', () => {
  it('novo usuário só até X dias', () => {
    const o = { ...base, target_audience: 'new_users', target_max_days: 7 };
    expect(isOfferEligible(o, buyer, now)).toBe(false);
    expect(isOfferEligible({ ...o, target_max_days: 10 }, buyer, now)).toBe(true);
  });
  it('veterano a partir de X dias', () => {
    expect(isOfferEligible({ ...base, target_audience: 'veterans', target_min_days: 30 }, buyer, now)).toBe(false);
  });
  it('usuário específico', () => {
    const o = { ...base, target_audience: 'specific_users', target_user_ids: ['u2'] };
    expect(isOfferEligible(o, buyer, now)).toBe(false);
    expect(isOfferEligible(o, { ...buyer, userId: 'u2' }, now)).toBe(true);
  });
  it('quem tem e quem não tem passe', () => {
    expect(isOfferEligible({ ...base, target_audience: 'has_plan' }, buyer, now)).toBe(false);
    expect(isOfferEligible({ ...base, target_audience: 'no_plan' }, buyer, now)).toBe(true);
  });
  it('limite de compras por conta', () => {
    expect(isOfferEligible({ ...base, max_purchases_per_user: 1 }, { ...buyer, paidCountByOffer: { o1: 1 } }, now)).toBe(false);
  });
  it('oferta expirada ou pausada', () => {
    expect(isOfferEligible({ ...base, expires_at: '2026-12-01T00:00:00Z' }, buyer, now)).toBe(false);
    expect(isOfferEligible({ ...base, is_active: false }, buyer, now)).toBe(false);
  });
});

describe('desconto do embaixador', () => {
  it('aplica a porcentagem', () => expect(applyDiscount(2000, 10)).toEqual({ pct: 10, finalCents: 1800, discountCents: 200 }));
  it('sem embaixador, preço cheio', () => expect(applyDiscount(2000, null).finalCents).toBe(2000));
  it('limita a 90% e mínimo de R$ 1', () => {
    expect(applyDiscount(2000, 100).finalCents).toBe(200);
    expect(applyDiscount(105, 50).finalCents).toBe(100);
  });
});
