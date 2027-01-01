import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { loadRewardAdmin, saveVignetteSetting, saveVisitCampaign } from '@/lib/visitRewards.functions';
import { campaignSchema, type CampaignDraft } from '@/lib/visitRewards';

const empty: CampaignDraft = { title: '', description: '', destination_url: '', reward_dantes: 5, min_seconds: 15, recurrence_hours: 24, max_per_user: null, max_total: null, advertiser_authorized: false, active: false };
export function VisitRewardsAdmin() {
  const { toast } = useToast(); const queryClient = useQueryClient();
  const load = useServerFn(loadRewardAdmin); const save = useServerFn(saveVisitCampaign); const toggle = useServerFn(saveVignetteSetting);
  const query = useQuery({ queryKey: ['reward-admin'], queryFn: () => load() });
  const [form, setForm] = useState<CampaignDraft | null>(null);
  const report = (e: unknown) => toast(e instanceof Error ? e.message : 'Não foi possível salvar.', 'error');
  const saveMutation = useMutation({ mutationFn: save, onError: report, onSuccess: async () => { toast('Campanha salva!', 'success'); setForm(null); await queryClient.invalidateQueries({ queryKey: ['reward-admin'] }); await queryClient.invalidateQueries({ queryKey: ['visit-rewards'] }); } });
  const toggleMutation = useMutation({ mutationFn: toggle, onError: report, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reward-admin'] }) });
  const submit = () => {
    const parsed = campaignSchema.safeParse(form);
    if (!parsed.success) { toast(parsed.error.issues[0]?.message ?? 'Revise a campanha.', 'error'); return; }
    saveMutation.mutate({ data: parsed.data });
  };
  const num = (key: keyof CampaignDraft, value: string, nullable = false) => form && setForm({ ...form, [key]: nullable && !value ? null : Number(value) });
  if (query.isPending) return <p className="text-grape-200/60">Carregando campanhas...</p>;
  if (query.isError) return <div className="card p-5"><p className="text-rose-300">Não foi possível carregar campanhas.</p><button className="btn-ghost mt-3" onClick={() => void query.refetch()}>Tentar novamente</button></div>;
  return <div className="space-y-6">
    <section className="card p-5"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4"><div className="min-w-0"><h2 className="font-semibold text-grape-50">Vignette Banner</h2><p className="text-sm text-grape-200/60">Zona 12615073 em Home, Personagens, Álbum, Biblioteca, Chatstory e Minijogos para Free/deslogados que aceitaram cookies.</p><p className="mt-1 text-xs text-grape-200/50">Fora de Login, Loja, Planos, Perfil, ADMIN e Tarefas. O anúncio não controla a recompensa.</p></div><button disabled={toggleMutation.isPending} className={query.data.enabled ? 'btn-primary' : 'btn-ghost'} onClick={() => toggleMutation.mutate({ data: { enabled: !query.data.enabled } })}>{query.data.enabled ? 'Ativo' : 'Pausado'}</button></div></section>
    <section><div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div className="min-w-0"><h2 className="font-semibold text-grape-50">Visitas recompensadas</h2><p className="text-sm text-grape-200/60">Use somente links de anunciantes que permitam recompensa. A Monetag desaconselha tráfego incentivado: não use o Vignette nestas campanhas.</p><p className="mt-1 text-xs text-grape-200/50">O tempo é validado pelo servidor, mas não comprova atividade no site externo. Limites vazios significam sem limite.</p></div><button className="btn-primary" onClick={() => setForm({ ...empty })}><Plus size={16} /> Nova campanha</button></div>
      {form && <div className="card mb-4 grid gap-4 p-5 sm:grid-cols-2">
        <label className="label sm:col-span-2">Título<input className="input mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="label sm:col-span-2">Descrição<textarea className="input mt-1" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label className="label sm:col-span-2">Link HTTPS<input className="input mt-1" value={form.destination_url} onChange={(e) => setForm({ ...form, destination_url: e.target.value })} /></label>
        <label className="label">Dantes<input className="input mt-1" type="number" min={1} value={form.reward_dantes} onChange={(e) => num('reward_dantes', e.target.value)} /></label>
        <label className="label">Tempo mínimo (segundos)<input className="input mt-1" type="number" min={5} value={form.min_seconds} onChange={(e) => num('min_seconds', e.target.value)} /></label>
        <label className="label">Repetir a cada (horas)<input className="input mt-1" type="number" min={0.1} step={0.1} value={form.recurrence_hours} onChange={(e) => num('recurrence_hours', e.target.value)} /></label>
        <label className="label">Limite por pessoa<input className="input mt-1" type="number" min={1} placeholder="Sem limite" value={form.max_per_user ?? ''} onChange={(e) => num('max_per_user', e.target.value, true)} /></label>
        <label className="label">Limite total<input className="input mt-1" type="number" min={1} placeholder="Sem limite" value={form.max_total ?? ''} onChange={(e) => num('max_total', e.target.value, true)} /></label>
        <label className="flex items-center gap-2 text-sm text-grape-100"><input type="checkbox" checked={form.advertiser_authorized} onChange={(e) => setForm({ ...form, advertiser_authorized: e.target.checked })} /> Anunciante autorizou visitas recompensadas</label>
        <label className="flex items-center gap-2 text-sm text-grape-100"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Campanha ativa</label>
        <div className="flex justify-end gap-2 sm:col-span-2"><button className="btn-ghost" onClick={() => setForm(null)}>Cancelar</button><button className="btn-primary" disabled={saveMutation.isPending} onClick={submit}>{saveMutation.isPending ? 'Salvando...' : 'Salvar campanha'}</button></div>
      </div>}
      <div className="space-y-2">{query.data.campaigns.length === 0 ? <p className="text-grape-200/50">Nenhuma campanha cadastrada.</p> : query.data.campaigns.map((item) => <div key={item.id} className="card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"><div className="min-w-0"><p className="truncate font-semibold text-grape-50">{item.title}</p><p className="text-xs text-grape-200/60">{item.reward_dantes} Dantes · {item.min_seconds}s · a cada {item.recurrence_hours}h · {item.active ? 'ativa' : 'pausada'} · limite pessoal {item.max_per_user ?? 'livre'} · total {item.max_total ?? 'livre'}</p></div><button aria-label={`Editar ${item.title}`} className="rounded-lg p-2 text-grape-200 hover:bg-white/10" onClick={() => setForm(item)}><Pencil size={16} /></button></div>)}</div>
    </section>
  </div>;
}
