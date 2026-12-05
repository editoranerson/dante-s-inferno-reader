import { describe, expect, it } from 'vitest';
import { allowsDantes, allowsMoney, packageBenefits, shopItemSchema } from './shop';

const combo = {
  name: 'Combo de teste', description: '', reward_type: 'combo', purchase_mode: 'both',
  price_dantes: 50, price_cents: 990, dantes_amount: 300, credits_amount: 30,
  credits_validity_days: 0, stock: -1, is_active: true, file_url: '', card_id: null,
} as const;

describe('pacotes da loja', () => {
  it('entrega Dantes e créditos juntos no pacote híbrido', () => {
    expect(packageBenefits(combo)).toEqual({ dantes: 300, credits: 30 });
  });
  it('pagamento ambos permite escolher dinheiro ou Dantes, não exige os dois', () => {
    expect(allowsMoney('both')).toBe(true);
    expect(allowsDantes('both')).toBe(true);
  });
  it('dinheiro somente não permite resgate por Dantes', () => {
    expect(allowsDantes('money')).toBe(false);
    expect(allowsMoney('money')).toBe(true);
  });
  it('Dantes somente não permite checkout em dinheiro', () => {
    expect(allowsMoney('dantes')).toBe(false);
    expect(allowsDantes('dantes')).toBe(true);
  });
  it('pacote de Dantes não entrega créditos antigos do formulário', () => {
    expect(packageBenefits({ ...combo, reward_type: 'dantes' })).toEqual({ dantes: 300, credits: 0 });
  });
  it('pacote de créditos não entrega Dantes antigos do formulário', () => {
    expect(packageBenefits({ ...combo, reward_type: 'credits' })).toEqual({ dantes: 0, credits: 30 });
  });
  it('aceita pacote híbrido com os dois preços independentes', () => {
    expect(shopItemSchema.parse(combo)).toMatchObject({ price_cents: 990, price_dantes: 50 });
  });
  it.each(['dantes_amount', 'credits_amount'] as const)('combo exige recompensa positiva em %s', (field) => {
    expect(shopItemSchema.safeParse({ ...combo, [field]: 0 }).success).toBe(false);
  });
  it('valida o preço em dinheiro mesmo quando o preço em Dantes está preenchido', () => {
    expect(shopItemSchema.safeParse({ ...combo, price_cents: 0 }).success).toBe(false);
  });
  it('valida o preço em Dantes mesmo quando o preço em dinheiro está preenchido', () => {
    expect(shopItemSchema.safeParse({ ...combo, price_dantes: 0 }).success).toBe(false);
  });
});