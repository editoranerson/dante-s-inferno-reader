import { useCallback, useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CalendarCheck, Check, Coins, Crown, Gift, Lock, Sparkles, Star, Zap } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { GuestBanner } from '@/components/GuestBanner';
import { Modal } from '@/components/Modal';
import { VisitRewardsPanel } from '@/components/VisitRewardsPanel';
import { navigateTo } from '@/lib/router';
import {
  checkinToday,
  chestItemName,
  getCheckinPosition,
  loadCheckin,
  type CheckinClaimResult,
  type CheckinData,
  type CheckinReward,
} from '@/lib/checkin';
import { claimDailyCheckin } from '@/lib/checkin.functions';

const emptyCatalog = { cards: [], packs: [], wallpapers: [] };

export function TarefasPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const claim = useServerFn(claimDailyCheckin);
  const [data, setData] = useState<CheckinData>({ config: null, days: [], chestItems: [], state: null, catalog: emptyCatalog });
  const [today, setToday] = useState(() => checkinToday());
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CheckinClaimResult | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const next = await loadCheckin(user?.id);
      setData(next);
      setToday(checkinToday());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o check-in.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { void load(); }, [load]);

  const position = getCheckinPosition(user ? data.state : null, today);
  const currentDay = user ? position.day : 1;
  const chestDay = data.days.length === 6;

  const redeem = async () => {
    if (!user) {
      navigateTo({ name: 'login' });
      return;
    }
    if (position.alreadyClaimed || claiming) return;
    setClaiming(true);
    try {
      const response = await claim();
      if (!response.ok) {
        if (response.error === 'already_claimed') toast('O check-in de hoje já foi resgatado.', 'info');
        else toast('Não foi possível concluir o check-in.', 'error');
        await load();
        return;
      }
      setResult(response);
      await Promise.all([refreshProfile(), load()]);
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : 'Não foi possível resgatar agora.', 'error');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      {!user && <GuestBanner />}
      <header className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-400">
          <CalendarCheck size={14} /> Ritual diário
        </div>
        <h1 className="font-display text-4xl font-semibold text-grape-50 sm:text-5xl">Tarefas</h1>
        <p className="mx-auto mt-3 max-w-xl text-grape-100/70">Uma visita por dia. Sete recompensas. No fim da sequência, o baú decide o que você leva.</p>
      </header>

      {loading ? (
        <div className="flex justify-center py-24"><div className="h-9 w-9 animate-spin rounded-full border-2 border-gold-400 border-t-transparent" /></div>
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-rose-300">{error}</p>
          <button onClick={() => void load()} className="btn-ghost mt-4">Tentar novamente</button>
        </div>
      ) : !data.config ? (
        <div className="card p-10 text-center text-grape-200/60">O check-in está sendo preparado. Volte em breve.</div>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-3xl border border-gold-400/20 bg-ink-900/80 p-5 shadow-2xl sm:p-7">
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold-400/10 blur-3xl" />
            <div className="relative mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gold-400"><Sparkles size={16} /> Ciclo de 7 dias</div>
                <p className="mt-1 text-sm text-grape-200/60">
                  {user ? `${position.completed} de 7 dias concluídos neste ciclo.` : 'Entre na sua conta para começar sua sequência.'}
                </p>
                {data.config.user_id && <span className="mt-2 inline-flex rounded-full bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300">Regras especiais para sua conta</span>}
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center">
                <span className="block text-[11px] uppercase tracking-wider text-grape-200/50">Próxima recompensa</span>
                <strong className="font-display text-xl text-grape-50">Dia {currentDay}</strong>
              </div>
            </div>

            <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {Array.from({ length: 6 }, (_, index) => {
                const dayNumber = index + 1;
                const reward = data.days.find((day) => day.day_number === dayNumber);
                const done = user && dayNumber <= position.completed;
                const current = dayNumber === currentDay && !position.alreadyClaimed;
                return (
                  <article key={dayNumber} className={`relative min-h-40 rounded-2xl border p-4 transition ${done ? 'border-mint-500/30 bg-mint-500/10' : current ? 'border-gold-400/60 bg-gold-400/10 shadow-glow' : 'border-white/10 bg-white/[0.035]'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${current ? 'text-gold-400' : 'text-grape-200/50'}`}>Dia {dayNumber}</span>
                      {done ? <Check size={17} className="text-mint-400" /> : !current && !done ? <Lock size={14} className="text-grape-200/40" /> : <Star size={15} className="text-gold-400" />}
                    </div>
                    <div className="mt-5 space-y-2 text-sm">
                      {!!reward?.dantes_amount && <div className="flex items-center gap-2 font-semibold text-grape-50"><Coins size={16} className="text-gold-400" /> {reward.dantes_amount} Dantes</div>}
                      {!!reward?.credits_amount && <div className="flex items-center gap-2 font-semibold text-grape-50"><Zap size={16} className="text-sky2-400" /> {reward.credits_amount} crédito{reward.credits_amount === 1 ? '' : 's'}</div>}
                    </div>
                  </article>
                );
              })}
              <article className={`relative col-span-2 min-h-40 overflow-hidden rounded-2xl p-[1px] sm:col-span-2 lg:col-span-1 ${currentDay === 7 ? 'bg-gradient-to-br from-gold-400 via-rose-400 to-gold-500 shadow-glow' : 'bg-gradient-to-br from-gold-400/50 to-rose-500/30'}`}>
                <div className="flex h-full flex-col rounded-[calc(1rem-1px)] bg-ink-900/95 p-4">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wider text-gold-400">Dia 7</span><Gift size={18} className="text-gold-400" /></div>
                  <strong className="mt-4 font-display text-lg text-grape-50">Baú surpresa</strong>
                  <p className="mt-1 text-xs leading-relaxed text-grape-200/60">{data.config.chest_item_count} prêmio{data.config.chest_item_count === 1 ? '' : 's'} sorteado{data.config.chest_item_count === 1 ? '' : 's'}</p>
                </div>
              </article>
            </div>

            <button
              onClick={() => void redeem()}
              disabled={claiming || (user && position.alreadyClaimed) || !chestDay}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-400 to-rose-500 px-6 py-3.5 text-sm font-bold text-ink-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {currentDay === 7 ? <Gift size={18} /> : <CalendarCheck size={18} />}
              {claiming ? 'Abrindo sua recompensa...' : !user ? 'Entrar para fazer check-in' : position.alreadyClaimed ? 'Check-in feito hoje — volte amanhã' : currentDay === 7 ? 'Abrir o baú do 7º dia' : `Resgatar recompensa do dia ${currentDay}`}
            </button>
          </section>

          <section className="mt-8 grid gap-4 md:grid-cols-[1fr_1.4fr]">
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-grape-50"><Gift size={20} className="text-gold-400" /> Dentro do baú</h2>
              <p className="mt-2 text-sm leading-relaxed text-grape-200/60">No sétimo dia, {data.config.chest_item_count} {data.config.chest_item_count === 1 ? 'item é sorteado' : 'itens são sorteados'} entre as possibilidades ao lado.</p>
            </div>
            <div className="card p-5">
              <div className="flex flex-wrap gap-2">
                {data.chestItems.length === 0 ? <p className="text-sm text-grape-200/60">O ADMIN ainda está escolhendo os prêmios.</p> : data.chestItems.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-grape-100/80">
                    {item.reward_type === 'dantes' && <Coins size={12} className="text-gold-400" />}
                    {item.reward_type === 'credits' && <Zap size={12} className="text-sky2-400" />}
                    {item.reward_type === 'plan' && <Crown size={12} className="text-rose-400" />}
                    {chestItemName(item, data.catalog)}
                    {['dantes', 'credits', 'plan'].includes(item.reward_type) && <span className="text-grape-200/50">· {item.min_amount === item.max_amount ? item.min_amount : `${item.min_amount}–${item.max_amount}`}{item.reward_type === 'plan' ? ' dias' : ''}</span>}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      <VisitRewardsPanel />

      {result && (
        <Modal open onClose={() => setResult(null)} title={result.day === 7 ? 'O baú abriu!' : `Dia ${result.day} concluído!`} maxWidth="max-w-md">
          <div className="text-center">
            <div className="mx-auto flex h-20 w-20 animate-scale-in items-center justify-center rounded-full bg-gradient-to-br from-gold-400 to-rose-500 text-ink-950 shadow-glow">
              {result.day === 7 ? <Gift size={38} /> : <Check size={38} />}
            </div>
            <p className="mt-4 text-sm text-grape-200/70">Sua recompensa já está na conta.</p>
            <div className="mt-5 space-y-2 text-left">
              {(result.rewards ?? []).map((reward, index) => <RewardRow key={`${reward.label}-${index}`} reward={reward} />)}
            </div>
            <button onClick={() => setResult(null)} className="btn-primary mt-6 w-full">Guardar prêmios</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function RewardRow({ reward }: { reward: CheckinReward }) {
  return (
    <div className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-3">
      <div className="flex items-center gap-3">
        <Sparkles size={17} className="shrink-0 text-gold-400" />
        <div><p className="font-semibold text-grape-50">{reward.label}</p>{reward.new === false && <p className="text-xs text-grape-200/50">Você já possuía este fundo.</p>}</div>
      </div>
      {!!reward.cards?.length && <ul className="ml-8 mt-2 space-y-1 text-xs text-grape-200/70">{reward.cards.map((card, index) => <li key={`${card.id}-${index}`}>• {card.name}</li>)}</ul>}
    </div>
  );
}
