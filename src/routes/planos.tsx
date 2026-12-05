import { createFileRoute, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

const App = lazy(() => import('@/App'));
export const Route = createFileRoute('/planos')({
  head: () => ({ meta: [
    { title: 'Planos por 30 dias — Querido Dante' },
    { name: 'description', content: 'Compre benefícios Dante Plus, Premium ou Premium+ por 30 dias com Pix ou cartão na InfinitePay, sem renovação automática.' },
    { property: 'og:title', content: 'Planos por 30 dias — Querido Dante' },
    { property: 'og:description', content: 'Escolha seu plano do Dante. Pagamento único e benefícios válidos por 30 dias.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <ClientOnly><Suspense fallback={null}><App /></Suspense></ClientOnly>,
});