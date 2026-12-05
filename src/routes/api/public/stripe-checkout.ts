import { createFileRoute } from '@tanstack/react-router';

// Existing subscriptions retain their signed webhook, but new sales use InfinitePay.
export const Route = createFileRoute('/api/public/stripe-checkout')({
  server: { handlers: {
    POST: async () => Response.json(
      { error: 'Novas compras usam a InfinitePay. Acesse a página de planos.' },
      { status: 410 },
    ),
  } },
});
