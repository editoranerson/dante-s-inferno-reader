import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Loader2, Sparkles, Coins, Zap, Crown } from 'lucide-react';
import { listMyOffers, createOfferCheckout } from '@/lib/infinitepay.functions';
import { formatBRL } from '@/lib/offers';
import { useToast } from '@/components/Toast';

type OfferItem = Awaited<ReturnType<typeof listMyOffers>>['offers'][number];
const PLAN_NAMES: Record<string, string> = { dante_plus: 'Dante Plus', dante_premium: 'Dante Premium', dante_premium_plus: 'Dante Premium+' };

export function OffersSection() {
  const list = useServerFn(listMyOffers);
  const checkout = useServerFn(createOfferCheckout);
  const { toast } = useToast();
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);

  useEffect(() => {
    list().then((r) => setOffers(r.offers)).catch(() => setOffers([])).finally(() => setLoading(false));
  }, [list]);

  const buy = async (id: string) => {
    setBuying(id);
    try {
      const r = await checkout({ data: { offerId: id } });
      if (!r.url) { toast(r.error ?? 'Não foi possível iniciar o pagamento.', 'error'); return; }
      window.location.href = r.url;
    } catch { toast('Erro de conexão. Tente novamente.', 'error'); }
    finally { setBuying(null); }
  };

  if (loading || offers.length === 0) return null;

  return (
    <section className="mb-10">
      <h2 className="mb-1 flex items-center gap-2 font-display text-2xl font-bold text-grape-50"><Sparkles size={22} className="text-gold-400" /> Pacotes e combos</h2>
      <p className="mb-4 text-sm text-grape-200/60">Pagamento único por Pix ou cartão na InfinitePay. Entrega automática após a confirmação.</p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((o) => (
          <div key={o.id} className="card flex flex-col border border-gold-500/30 bg-ink-800/40 p-5">
            {o.badge_text && <span className="mb-2 self-start rounded-full bg-gold-500/15 px-2.5 py-0.5 text-xs font-medium text-gold-300">{o.badge_text}</span>}
            <h3 className="mb-1 font-display text-lg font-semibold text-grape-50">{o.name}</h3>
            {o.description && <p className="mb-3 text-sm text-grape-200/60">{o.description}</p>}
            <ul className="mb-4 flex-1 space-y-1 text-sm text-grape-100">
              {o.plan && <li className="flex items-center gap-2"><Crown size={15} className="shrink-0 text-gold-400" /> Passe {PLAN_NAMES[o.plan] ?? o.plan} por 30 dias</li>}
              {o.dantes_amount > 0 && <li className="flex items-center gap-2"><Coins size={15} className="shrink-0 text-gold-400" /> {o.dantes_amount} Dantes</li>}
              {o.credits_amount > 0 && <li className="flex items-center gap-2"><Zap size={15} className="shrink-0 text-gold-400" /> {o.credits_amount} créditos de IA</li>}
            </ul>
            <div className="mb-3">
              {o.discount_pct > 0 && <span className="mr-2 text-sm text-grape-200/50 line-through">{formatBRL(o.price_cents)}</span>}
              <span className="font-display text-2xl font-bold text-gold-300">{formatBRL(o.final_cents)}</span>
              {o.discount_pct > 0 && <p className="text-xs text-emerald-300">{o.discount_pct}% de desconto da sua indicação</p>}
            </div>
            <button onClick={() => buy(o.id)} disabled={buying !== null} className="btn-primary inline-flex w-full items-center justify-center gap-2 disabled:opacity-50">
              {buying === o.id ? <><Loader2 size={16} className="animate-spin" /> Gerando pagamento...</> : <>Comprar por {formatBRL(o.final_cents)}</>}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
