import danteImg from '@/assets/dante-ano-novo.webp';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { navigateTo } from '@/lib/router';
import { CountdownBlocks } from '@/components/NewYearCountdown';

export function AnoNovoPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <Button type="button" variant="ghost" onClick={() => navigateTo({ name: 'home' })} className="mb-5 text-muted-foreground">
        <ArrowLeft /> Voltar
      </Button>
      <h1 className="mb-6 text-center font-display text-2xl font-bold text-foreground sm:text-3xl">
        Contagem da virada — Ano novo, de novo
      </h1>
      <CountdownBlocks big />
      <img src={danteImg} alt="Dante enrolado no pisca-pisca com relógio no pulso" width={896} height={1200} className="mx-auto mt-6 h-auto w-full max-w-xl rounded-lg" />
    </div>
  );
}