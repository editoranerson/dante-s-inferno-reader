import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/lib/supabase';
import { createCreditCampaign, toggleCreditCampaign } from '@/lib/creditCampaigns.functions';
import { campaignDateToISO, campaignSchema } from '@/lib/creditCampaigns';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';

const empty = { name: '', credits: '10', start: '', end: '', audience: 'all', code: '' };
const formatDate = (v: string) => new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
export function CreditCampaignsAdmin() {
  const [open,setOpen] = useState(false);
  const [form,setForm] = useState(empty);
  const { toast } = useToast();
  const qc = useQueryClient();
  const create = useServerFn(createCreditCampaign);
  const toggle = useServerFn(toggleCreditCampaign);
  const campaigns = useQuery({ queryKey: ['credit-campaigns'], queryFn: async () => {
    const { data,error } = await supabase.from('credit_campaigns').select('*').order('created_at', { ascending: false });
    if (error) throw new Error('Não foi possível carregar as campanhas.');
    return data;
  }});
  const invalidate = () => { void qc.invalidateQueries({ queryKey: ['credit-campaigns'] }); void qc.invalidateQueries({ queryKey: ['campaign-credits'] }); };
  const save = useMutation({ mutationFn: create, onSuccess: () => { invalidate(); setOpen(false); toast('Campanha criada. A entrega será automática durante o prazo.', 'success'); }, onError: e => toast(e.message,'error') });
  const pause = useMutation({ mutationFn: toggle, onSuccess: invalidate, onError: e => toast(e.message,'error') });
  const submit = () => {
    try {
      if (form.audience === 'ambassador' && !form.code.trim()) return toast('Informe o código do embaixador.', 'error');
      const parsed = campaignSchema.safeParse({ name: form.name, credits: Number(form.credits), starts_at: campaignDateToISO(form.start), ends_at: campaignDateToISO(form.end), ambassador_code: form.audience === 'all' ? null : form.code });
      if (!parsed.success) return toast('Confira o nome, a quantidade e o prazo da campanha.', 'error');
      save.mutate({ data: parsed.data });
    } catch { toast('Informe início e término válidos.', 'error'); }
  };
  const input = 'w-full rounded-lg border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-grape-50';
  return <section>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-xl font-bold text-grape-50">Campanhas de créditos</h2><p className="text-sm text-grape-200/70">Bônus gratuitos, entregues uma vez por conta. Horários de Brasília.</p></div><button className="btn-primary" onClick={() => { setForm(empty); setOpen(true); }}>Nova campanha</button></div>
    <p className="mb-4 rounded-xl border border-white/10 p-4 text-sm text-grape-200/70">O bônus é usado primeiro e não reduz a cota diária ou mensal. Todos têm o mesmo prazo. Pausar suspende o uso; reativar não entrega outro pacote. Para mudar o público, a quantidade ou as datas, crie outra campanha.</p>
    {campaigns.isPending ? <p>Carregando campanhas...</p> : campaigns.isError ? <p role="alert">{campaigns.error.message}</p> : !campaigns.data?.length ? <p className="text-grape-200/60">Nenhuma campanha cadastrada.</p> : <div className="space-y-3">{campaigns.data.map(c => <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-xl border border-white/10 p-4"><div className="min-w-0"><h3 className="font-semibold text-grape-50">{c.name}</h3><p className="text-sm text-grape-200/70">{c.credits} créditos · {c.ambassador_id ? 'Indicados do embaixador selecionado' : 'Todos os usuários'}</p><p className="text-xs text-grape-200/60">{formatDate(c.starts_at)} — {formatDate(c.ends_at)} (Brasília)</p><p className="text-xs text-gold-300">{!c.is_active ? 'Pausada' : Date.parse(c.ends_at) <= Date.now() ? 'Encerrada' : Date.parse(c.starts_at) > Date.now() ? 'Agendada' : 'Em campanha'}</p></div><button className="btn-secondary self-center" disabled={pause.isPending} onClick={() => pause.mutate({ data: { id: c.id, is_active: !c.is_active } })}>{c.is_active ? 'Pausar' : 'Reativar'}</button></div>)}</div>}
    <Modal open={open} onClose={() => setOpen(false)} title="Nova campanha de créditos" maxWidth="max-w-lg"><div className="space-y-4">
      <label className="block text-sm text-grape-100">Nome da campanha<input className={input} value={form.name} onChange={e => setForm({ ...form,name:e.target.value })} /></label>
      <label className="block text-sm text-grape-100">Créditos por usuário<input className={input} type="number" min="1" max="1000000" value={form.credits} onChange={e => setForm({ ...form,credits:e.target.value })} /></label>
      <label className="block text-sm text-grape-100">Início (Brasília)<input className={input} type="datetime-local" value={form.start} onChange={e => setForm({ ...form,start:e.target.value })} /></label>
      <label className="block text-sm text-grape-100">Término (Brasília)<input className={input} type="datetime-local" value={form.end} onChange={e => setForm({ ...form,end:e.target.value })} /></label>
      <label className="block text-sm text-grape-100">Público<select className={input} value={form.audience} onChange={e => setForm({ ...form,audience:e.target.value })}><option value="all">Todos os usuários</option><option value="ambassador">Indicados de um embaixador</option></select></label>
      {form.audience === 'ambassador' && <label className="block text-sm text-grape-100">Código do embaixador<input className={input} value={form.code} onChange={e => setForm({ ...form,code:e.target.value })} /></label>}
      <button className="btn-primary w-full" disabled={save.isPending} onClick={submit}>{save.isPending ? 'Salvando...' : 'Criar campanha'}</button>
    </div></Modal>
  </section>;
}
