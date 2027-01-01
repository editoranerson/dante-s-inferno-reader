import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, ExternalLink, Timer } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { finishRewardVisit, loadVisitRewards, startRewardVisit } from '@/lib/visitRewards.functions';
import { campaignAvailability, rewardErrors, visitSecondsRemaining, type RewardVisit, type VisitCampaign } from '@/lib/visitRewards';

export function VisitRewardsPanel() {
  const { user, refreshProfile } = useAuth(); const { toast } = useToast();
  const load = useServerFn(loadVisitRewards); const start = useServerFn(startRewardVisit); const finish = useServerFn(finishRewardVisit);
  const queryClient = useQueryClient();
  const key = ['visit-rewards', user?.id];
  const query = useQuery({ queryKey: key, queryFn: () => load(), enabled: !!user, refetchOnWindowFocus: true });
  const [now, setNow] = useState(0);
  const attempted = useRef(new Set<string>());
  const claimInFlight = useRef(false);
  const refresh = async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: key }), refreshProfile()]); };
  const finishMutation = useMutation({ mutationFn: finish, onSuccess: async (result) => {
    if (!result.ok) toast(rewardErrors[result.error ?? ''] ?? 'Recompensa indisponível.', 'error');
    else if (!result.already_claimed) toast(`Você recebeu ${result.reward_dantes} Dantes!`, 'success');
    await refresh();
  }, onError: () => toast('Não foi possível entregar a recompensa. Tente novamente.', 'error') });
  const startMutation = useMutation({ mutationFn: start });
  const visits = query.data?.visits ?? [];
  const pending = visits.filter((v) => !v.claimed_at && Date.parse(v.expires_at) > now);
  const claim = async (v: RewardVisit) => {
    if (claimInFlight.current) return;
    claimInFlight.current = true;
    try { await finishMutation.mutateAsync({ data: { visitId: v.id } }); } catch { /* mutation reports failures */ }
    finally { claimInFlight.current = false; }
  };
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  // On return (including a reload), settle eligible attempts once. Server time is authoritative.
  useEffect(() => {
    if (document.visibilityState !== 'visible' || claimInFlight.current) return;
    const ready = pending.find((v) => visitSecondsRemaining(v, now) === 0 && !attempted.current.has(v.id));
    if (ready) { attempted.current.add(ready.id); void claim(ready); }
  }, [now, query.data]);
  const visit = async (campaign: VisitCampaign) => {
    const tab = window.open('', '_blank');
    if (!tab) { toast('Permita abrir uma nova aba para iniciar a visita.', 'info'); return; }
    tab.opener = null;
    try {
      const result = await startMutation.mutateAsync({ data: { campaignId: campaign.id } });
      if (!result.ok || !result.visit) { tab.close(); toast(rewardErrors[result.error ?? ''] ?? 'Campanha indisponível.', 'error'); return; }
      tab.location.href = result.visit.destination_url;
      await queryClient.invalidateQueries({ queryKey: key });
    } catch { tab.close(); toast('Não foi possível iniciar a visita.', 'error'); }
  };
  if (!user) return <section className="card mt-8 p-5"><h2 className="font-display text-2xl text-grape-50">Visite e ganhe</h2><p className="mt-2 text-sm text-grape-200/60">Entre na sua conta para ver as campanhas de visitas recompensadas.</p></section>;
  return <section className="mt-8" aria-label="Visitas recompensadas">
    <h2 className="font-display text-2xl font-semibold text-grape-50">Visite e ganhe</h2><p className="mt-1 text-sm text-grape-200/60">Abra o parceiro, aguarde o tempo indicado e volte para receber automaticamente.</p>
    <p className="mb-4 mt-1 text-xs text-grape-200/50">A recompensa verifica o tempo decorrido, não sua atividade dentro do site externo.</p>
    {query.isPending ? <p className="text-grape-200/60">Carregando campanhas...</p> : query.isError ? <button className="btn-ghost" onClick={() => void query.refetch()}>Tentar carregar campanhas novamente</button> : query.data.campaigns.length === 0 ? <p className="card p-5 text-grape-200/60">Nenhuma campanha ativa no momento.</p> : <div className="grid gap-3 md:grid-cols-2">{query.data.campaigns.map((campaign) => {
      const v = pending.find((item) => item.campaign_id === campaign.id); const remaining = v ? visitSecondsRemaining(v, now) : 0;
      const availability = campaignAvailability(campaign, visits, now);
      return <article key={campaign.id} className="card p-5"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><div className="min-w-0"><h3 className="truncate font-semibold text-grape-50">{campaign.title}</h3>{campaign.description && <p className="mt-1 text-sm text-grape-200/60">{campaign.description}</p>}</div><span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-gold-400"><Coins size={15} /> {v?.reward_dantes ?? campaign.reward_dantes}</span></div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-grape-200/50"><Timer size={13} /> Mínimo de {campaign.min_seconds}s · a cada {campaign.recurrence_hours}h</p>
      {v ? <><a className="mt-3 block text-sm text-grape-200 underline" href={v.destination_url} target="_blank" rel="noopener noreferrer">Reabrir anunciante</a><button className="btn-primary mt-3 w-full" disabled={remaining > 0 || finishMutation.isPending} onClick={() => void claim(v)}>{remaining > 0 ? `Aguarde ${remaining}s` : finishMutation.isPending ? 'Entregando...' : 'Receber Dantes'}</button></> : <button className="btn-primary mt-4 w-full" disabled={!availability.allowed || startMutation.isPending} onClick={() => void visit(campaign)}><ExternalLink size={15} /> {availability.label}</button>}</article>;
    })}</div>}
  </section>;
}
