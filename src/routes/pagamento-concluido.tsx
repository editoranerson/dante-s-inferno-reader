import { createFileRoute, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

const App = lazy(() => import('@/App'));
export const Route = createFileRoute('/pagamento-concluido')({
  head: () => ({ meta: [
    { title: 'Confirmação de pagamento — Querido Dante' },
    { name: 'description', content: 'Consulte a confirmação do seu pagamento InfinitePay e a liberação dos benefícios do Querido Dante.' },
    { property: 'og:title', content: 'Confirmação de pagamento — Querido Dante' },
    { property: 'og:description', content: 'Acompanhe a confirmação da sua compra e o prazo dos benefícios do Dante.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'robots', content: 'noindex' },
  ] }),
  component: () => <ClientOnly><Suspense fallback={null}><App /></Suspense></ClientOnly>,
});