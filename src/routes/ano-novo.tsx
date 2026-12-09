import { createFileRoute, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

const App = lazy(() => import('@/App'));

export const Route = createFileRoute('/ano-novo')({
  head: () => ({ meta: [
    { title: 'Contagem da virada de 2027 — Querido Dante' },
    { name: 'description', content: 'Ano novo, de novo: acompanhe com Dante a contagem regressiva para 2027 no horário de Brasília.' },
    { property: 'og:title', content: 'Contagem da virada de 2027 — Querido Dante' },
    { property: 'og:description', content: 'Contagem da virada — Ano novo, de novo. Dante espera 2027 com você, no horário de Brasília.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <ClientOnly><Suspense fallback={null}><App /></Suspense></ClientOnly>,
});