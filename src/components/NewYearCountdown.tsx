import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getNewYearCountdown } from '@/lib/new-year';
import { navigateTo } from '@/lib/router';

export function CountdownBlocks({ big = false }: { big?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const countdown = getNewYearCountdown(now ?? 0);
  if (now !== null && countdown.done) {
    return <p className="font-display text-3xl font-bold text-foreground">Feliz 2027!</p>;
  }
  return (
    <div className={`mx-auto grid w-full grid-cols-4 gap-2 ${big ? 'max-w-md sm:gap-4' : 'max-w-xs'}`} aria-label="Contagem regressiva para 2027 no horário de Brasília">
      {countdown.parts.map(part => (
        <div key={part.label} className={`flex min-w-0 flex-col items-center rounded-md border border-border bg-card text-card-foreground ${big ? 'py-3 sm:py-4' : 'py-2'}`}>
          <span className={`font-display font-bold tabular-nums ${big ? 'text-3xl sm:text-5xl' : 'text-xl'}`}>
            {now === null ? '—' : String(part.value).padStart(2, '0')}
          </span>
          <span className="mt-1 text-[10px] uppercase text-muted-foreground">{part.label}</span>
        </div>
      ))}
    </div>
  );
}

export function NewYearCard() {
  return (
    <section className="mx-auto max-w-3xl px-4 pb-8 sm:px-6">
      <Button asChild variant="outline" className="group h-auto w-full flex-col gap-4 whitespace-normal p-5 text-center">
        <Link to="/ano-novo" onClick={() => navigateTo({ name: 'ano_novo' })}>
          <span className="flex items-center justify-center gap-3 font-display text-lg font-semibold">
            Contagem da virada — Ano novo, de novo
            <ArrowRight className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </span>
          <CountdownBlocks />
        </Link>
      </Button>
    </section>
  );
}