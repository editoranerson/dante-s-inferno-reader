import { describe, expect, it } from 'vitest';
import { getCheckinPosition, validateChestItem, validateDailyDays } from './checkin';

describe('sequência do check-in', () => {
  it('começa no dia 1 para quem nunca resgatou', () => {
    expect(getCheckinPosition(null, '2026-12-07')).toMatchObject({ day: 1, alreadyClaimed: false, completed: 0 });
  });

  it('avança somente um dia quando o check-in anterior foi ontem', () => {
    expect(getCheckinPosition({ user_id: 'u', last_day: 3, last_claim_date: '2026-12-06' }, '2026-12-07'))
      .toMatchObject({ day: 4, alreadyClaimed: false, completed: 3 });
  });

  it('não permite um segundo resgate na mesma data', () => {
    expect(getCheckinPosition({ user_id: 'u', last_day: 2, last_claim_date: '2026-12-07' }, '2026-12-07'))
      .toMatchObject({ day: 3, alreadyClaimed: true, completed: 2 });
  });

  it('reinicia no dia 1 quando a sequência é interrompida', () => {
    expect(getCheckinPosition({ user_id: 'u', last_day: 5, last_claim_date: '2026-12-04' }, '2026-12-07'))
      .toMatchObject({ day: 1, alreadyClaimed: false, completed: 0 });
  });

  it('volta ao dia 1 depois do baú do sétimo dia', () => {
    expect(getCheckinPosition({ user_id: 'u', last_day: 7, last_claim_date: '2026-12-06' }, '2026-12-07'))
      .toMatchObject({ day: 1, alreadyClaimed: false, completed: 0 });
  });
});

describe('regras editáveis do ADMIN', () => {
  it('aceita o padrão inicial de 2 Dantes e zero crédito', () => {
    expect(validateDailyDays(Array.from({ length: 6 }, () => ({ dantes_amount: 2, credits_amount: 0 })))).toBeNull();
  });

  it('exige ao menos um prêmio em cada dia comum', () => {
    expect(validateDailyDays(Array.from({ length: 6 }, () => ({ dantes_amount: 0, credits_amount: 0 })))).toContain('dia 1');
  });

  it('não aceita café como prêmio do baú', () => {
    expect(validateChestItem({ reward_type: 'coffee', reference_id: null, plan: null, min_amount: 1, max_amount: 1, weight: 10 }))
      .toBe('Este tipo de prêmio não é permitido no baú.');
  });

  it('sorteia Dantes dentro de uma faixa válida', () => {
    expect(validateChestItem({ reward_type: 'dantes', reference_id: null, plan: null, min_amount: 2, max_amount: 2, weight: 10 })).toBeNull();
    expect(validateChestItem({ reward_type: 'dantes', reference_id: null, plan: null, min_amount: 5, max_amount: 2, weight: 10 })).toContain('mínima e máxima');
  });

  it('exige a carta, pack ou fundo escolhido', () => {
    expect(validateChestItem({ reward_type: 'card', reference_id: null, plan: null, min_amount: 1, max_amount: 1, weight: 10 }))
      .toBe('Selecione o item que será sorteado.');
  });
});
