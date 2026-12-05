import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isConfirmedPayment, paidPlanSchema, planPriceCents, safeCheckoutUrl } from './infinitepay';

const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: mocks }));
import { confirmPayment, createPaymentLink } from './infinitepay.server';

const reference = { orderId: '11111111-1111-4111-8111-111111111111', transactionNsu: 'transaction-1', slug: 'invoice-1' };
const order = { id: reference.orderId, user_id: 'owner', amount_cents: 490, status: 'pending', benefit_expires_at: null, transaction_nsu: null, invoice_slug: null };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('INFINITEPAY_API_KEY', 'test-only-not-a-credential');
  vi.stubEnv('INFINITEPAY_HANDLE', 'test-account');
  mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: order, error: null }) }) }) });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('pagamentos InfinitePay', () => {
  it.each([['dante_plus', 490], ['dante_premium', 990], ['dante_premium_plus', 1990]] as const)('mantém preço de %s em centavos', (plan, cents) => {
    expect(planPriceCents(plan)).toBe(cents);
  });
  it('não vende o Free', () => expect(paidPlanSchema.safeParse('free').success).toBe(false));
  it('rejeita aviso que apenas diz paid', () => expect(isConfirmedPayment({ paid: true, amount: 490 }, 490)).toBe(false));
  it('rejeita valor diferente do pedido', () => expect(isConfirmedPayment({ success: true, paid: true, amount: 1 }, 490)).toBe(false));
  it('aceita taxas adicionais do cartão sem confundir paid_amount com amount', () => {
    expect(isConfirmedPayment({ success: true, paid: true, amount: 490, paid_amount: 515 }, 490)).toBe(true);
  });
  it('não aceita links externos disfarçados', () => expect(safeCheckoutUrl('https://infinitepay.io.evil.test/payment')).toBeNull());
  it('não entrega benefícios de outro comprador', async () => {
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    await expect(confirmPayment(reference, 'other')).rejects.toThrow('Pedido não encontrado');
    expect(fetchMock).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('não entrega com confirmação falsa', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, paid: false, amount: 490 })));
    expect((await confirmPayment(reference, 'owner')).status).toBe('pending');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('não entrega com valor pago incorreto', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, paid: true, amount: 100 })));
    expect((await confirmPayment(reference, 'owner')).status).toBe('pending');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('confirma na API antes de liberar o pedido exato', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ success: true, paid: true, amount: 490 }));
    vi.stubGlobal('fetch', fetchMock);
    mocks.rpc.mockResolvedValue({ data: { ok: true, expires_at: '2027-01-04T12:00:00Z' }, error: null });
    expect((await confirmPayment(reference, 'owner')).status).toBe('paid');
    expect(fetchMock).toHaveBeenCalledWith('https://api.checkout.infinitepay.io/payment_check', expect.objectContaining({ method: 'POST' }));
    expect(mocks.rpc).toHaveBeenCalledWith('fulfill_infinitepay_order', { p_order_id: reference.orderId,
      p_transaction_nsu: 'transaction-1', p_invoice_slug: 'invoice-1', p_amount_cents: 490 });
  });
  it('não entrega duas vezes ao receber novamente o mesmo aviso', async () => {
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: {
      ...order, status: 'paid', transaction_nsu: reference.transactionNsu, invoice_slug: reference.slug,
      benefit_expires_at: '2027-01-04T12:00:00Z',
    }, error: null }) }) }) });
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    expect((await confirmPayment(reference)).status).toBe('paid');
    expect(mocks.rpc).not.toHaveBeenCalled(); expect(fetchMock).not.toHaveBeenCalled();
  });
  it('gera uma compra única com os 30 dias e valor definido pelo servidor', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ url: 'https://invoice.infinitepay.io/test' }));
    vi.stubGlobal('fetch', fetchMock);
    await createPaymentLink({ orderId: reference.orderId, description: 'Dante Plus — 30 dias', amountCents: 490, origin: 'https://example.test' });
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error('API não chamada');
    const init = call[1] as RequestInit;
    const payload = JSON.parse(String(init.body));
    expect(payload.items).toEqual([{ description: 'Dante Plus — 30 dias', price: 490, quantity: 1 }]);
    expect(payload.options.single_payment).toBe(true);
    expect(payload.webhook_url).toBe('https://example.test/api/public/infinitepay-webhook');
  });
});