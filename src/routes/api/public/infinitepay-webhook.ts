import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

const webhookSchema = z.object({
  order_nsu: z.string().uuid(), transaction_nsu: z.string().min(1).max(200),
  invoice_slug: z.string().min(1).max(200),
});

export const Route = createFileRoute('/api/public/infinitepay-webhook')({
  server: { handlers: {
    POST: async ({ request }) => {
      if (Number(request.headers.get('content-length') ?? '0') > 65536) return new Response('Payload too large', { status: 413 });
      try {
        const body = await request.text();
        if (body.length > 65536) return new Response('Payload too large', { status: 413 });
        const parsed = webhookSchema.safeParse(JSON.parse(body));
        if (!parsed.success) return new Response('Invalid payload', { status: 400 });
        // InfinitePay does not sign webhooks. Verify with payment_check before any write.
        const { confirmPayment } = await import('@/lib/infinitepay.server');
        const result = await confirmPayment({ orderId: parsed.data.order_nsu,
          transactionNsu: parsed.data.transaction_nsu, slug: parsed.data.invoice_slug });
        return new Response(result.status === 'paid' ? 'ok' : 'Payment not confirmed', {
          status: result.status === 'paid' ? 200 : 400,
        });
      } catch { return new Response('Unable to confirm payment', { status: 400 }); }
    },
  } },
});