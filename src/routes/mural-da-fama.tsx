import { createFileRoute, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

const App = lazy(() => import('@/App'));

export const Route = createFileRoute('/mural-da-fama')({
  head: () => ({
    meta: [
      { title: 'Mural da Fama — Querido Dante' },
      { name: 'description', content: 'Conheça os personagens de Querido Dante que brilharam no ano, no mês e em cada capítulo.' },
      { property: 'og:title', content: 'Mural da Fama — Querido Dante' },
      { property: 'og:description', content: 'Os melhores personagens do ano, do mês e de cada capítulo no universo de Querido Dante.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: () => <ClientOnly><Suspense fallback={null}><App /></Suspense></ClientOnly>,
});
