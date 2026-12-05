import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, Tag } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal } from '@/components/Modal';
import { AUDIENCE_LABELS, formatBRL, type OfferAudience } from '@/lib/offers';

interface Offer {
  id: string; name: string; description: string | null; badge_text: string | null;
  price_cents: number; plan: string | null; dantes_amount: number; credits_amount: number;
  target_audience: OfferAudience; target_min_days: number | null; target_max_days: number | null;
  target_user_ids: string[] | null; max_purchases_per_user: number | null;
  is_active: boolean; expires_at: string | null; sort_order: number;
}

const PLANS: Record<string, string> = { '': 'Sem passe', dante_plus: 'Dante Plus', dante_premium: 'Dante Premium', dante_premium_plus: 'Dante Premium+' };

const EMPTY = {
  name: '', description: '', badge_text: '', price: '', plan: '', dantes: '0', credits: '0',
  audience: 'all' as OfferAudience, min_days: '', max_days: '', users: '', max_purchases: '',
  is_active: true, expires_at: '', sort_order: '0',
};

const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Math.floor(Number(v))));

export function OffersAdmin() {
  const { toast } = useToast();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('payment_offers').select('*').order('sort_order').order('created_at');
    if (error) toast(`Erro ao carregar ofertas: ${error.message}`, 'error');
    setOffers((data as Offer[]) ?? []);
    setLoading(false);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const set = (k: keyof typeof EMPTY, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const openNew = () => { setEditing(null); setForm({ ...EMPTY }); setOpen(true); };

  const openEdit = async (o: Offer) => {
    setEditing(o);
    let users = '';
    if (o.target_user_ids?.length) {
      const { data } = await supabase.from('profiles').select('id,email').in('id', o.target_user_ids);
      const map = new Map((data ?? []).map((p: { id: string; email: string | null }) => [p.id, p.email ?? p.id]));
      users = o.target_user_ids.map((id) => map.get(id) ?? id).join('\n');
    }
    setForm({
      name: o.name, description: o.description ?? '', badge_text: o.badge_text ?? '',
      price: (o.price_cents / 100).toFixed(2).replace('.', ','), plan: o.plan ?? '',
      dantes: String(o.dantes_amount), credits: String(o.credits_amount), audience: o.target_audience,
      min_days: o.target_min_days?.toString() ?? '', max_days: o.target_max_days?.toString() ?? '', users,
      max_purchases: o.max_purchases_per_user?.toString() ?? '', is_active: o.is_active,
      expires_at: o.expires_at ? o.expires_at.slice(0, 10) : '', sort_order: String(o.sort_order),
    });
    setOpen(true);
  };

  const resolveUsers = async (): Promise<string[] | null> => {
    const entries = form.users.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    const emails = entries.filter((e) => e.includes('@')).map((e) => e.toLowerCase());
    const ids = entries.filter((e) => !e.includes('@'));
    if (emails.length) {
      const { data } = await supabase.from('profiles').select('id,email').in('email', emails);
      const found = (data ?? []) as { id: string; email: string | null }[];
      const missing = emails.filter((e) => !found.some((p) => p.email?.toLowerCase() === e));
      if (missing.length) { toast(`E-mail não encontrado: ${missing.join(', ')}`, 'error'); return null; }
      ids.push(...found.map((p) => p.id));
    }
    return [...new Set(ids)];
  };

  const save = async () => {
    const priceCents = Math.round(Number(form.price.replace(/\./g, '').replace(',', '.')) * 100);
    const dantes = num(form.dantes) ?? 0;
    const credits = num(form.credits) ?? 0;
    if (!form.name.trim()) return toast('Dê um nome à oferta.', 'error');
    if (!Number.isFinite(priceCents) || priceCents < 100) return toast('O preço mínimo é R$ 1,00.', 'error');
    if (!form.plan && dantes === 0 && credits === 0) return toast('A oferta precisa ter passe, Dantes ou créditos.', 'error');
    if (form.audience === 'new_users' && num(form.max_days) == null) return toast('Informe até quantos dias de cadastro.', 'error');
    if (form.audience === 'veterans' && num(form.min_days) == null) return toast('Informe a partir de quantos dias de cadastro.', 'error');
    let userIds: string[] | null = null;
    if (form.audience === 'specific_users') {
      userIds = await resolveUsers();
      if (!userIds) return;
      if (!userIds.length) return toast('Informe ao menos um usuário.', 'error');
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(), description: form.description.trim() || null, badge_text: form.badge_text.trim() || null,
      price_cents: priceCents, plan: form.plan || null, plan_days: form.plan ? 30 : 0,
      dantes_amount: dantes, credits_amount: credits, target_audience: form.audience,
      target_min_days: num(form.min_days), target_max_days: num(form.max_days), target_user_ids: userIds,
      max_purchases_per_user: num(form.max_purchases), is_active: form.is_active,
      expires_at: form.expires_at ? new Date(`${form.expires_at}T23:59:59-03:00`).toISOString() : null,
      sort_order: num(form.sort_order) ?? 0,
    };
    const { error } = editing
      ? await supabase.from('payment_offers').update(payload).eq('id', editing.id)
      : await supabase.from('payment_offers').insert(payload);
    setSaving(false);
    if (error) return toast(`Erro ao salvar: ${error.message}`, 'error');
    toast(editing ? 'Oferta atualizada.' : 'Oferta criada.', 'success');
    setOpen(false);
    load();
  };

  const remove = async (o: Offer) => {
    if (!confirm(`Excluir a oferta "${o.name}"? Pedidos antigos continuam registrados.`)) return;
    const { error } = await supabase.from('payment_offers').delete().eq('id', o.id);
    if (error) return toast(`Não foi possível excluir (talvez já tenha vendas — pause em vez de excluir): ${error.message}`, 'error');
    load();
  };

  const toggle = async (o: Offer) => {
    const { error } = await supabase.from('payment_offers').update({ is_active: !o.is_active }).eq('id', o.id);
    if (error) return toast(`Erro: ${error.message}`, 'error');
    load();
  };

  const contents = (o: Offer) => [o.plan && `${PLANS[o.plan] ?? o.plan} (30 dias)`, o.dantes_amount > 0 && `${o.dantes_amount} Dantes`, o.credits_amount > 0 && `${o.credits_amount} créditos de IA`].filter(Boolean).join(' + ');

  const input = 'w-full rounded-lg border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-grape-50';
  const label = 'mb-1 block text-xs font-medium text-grape-200/70';

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-grape-50">Ofertas e Combos (R$)</h2>
          <p className="text-sm text-grape-200/60">Pacotes vendidos com dinheiro real pela InfinitePay. O desconto do embaixador é aplicado sozinho no pagamento.</p>
        </div>
        <button onClick={openNew} className="btn-primary inline-flex items-center gap-2"><Plus size={16} /> Nova oferta</button>
      </div>

      {loading ? <p className="text-grape-200/60">Carregando...</p> : offers.length === 0 ? (
        <p className="rounded-xl border border-white/10 p-6 text-center text-grape-200/60">Nenhuma oferta cadastrada ainda.</p>
      ) : (
        <div className="space-y-3">
          {offers.map((o) => (
            <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/10 bg-ink-800/40 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-grape-50">{o.name}</span>
                  {o.badge_text && <span className="rounded-full bg-gold-500/15 px-2 py-0.5 text-[11px] text-gold-300">{o.badge_text}</span>}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${o.is_active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/5 text-grape-200/50'}`}>{o.is_active ? 'Ativa' : 'Pausada'}</span>
                </div>
                <p className="text-sm text-grape-200/70">{formatBRL(o.price_cents)} · {contents(o)}</p>
                <p className="text-xs text-grape-200/50">
                  {AUDIENCE_LABELS[o.target_audience] ?? o.target_audience}
                  {o.target_min_days != null && ` · ≥ ${o.target_min_days} dias`}
                  {o.target_max_days != null && ` · ≤ ${o.target_max_days} dias`}
                  {o.target_audience === 'specific_users' && ` · ${o.target_user_ids?.length ?? 0} usuário(s)`}
                  {o.max_purchases_per_user != null && ` · máx. ${o.max_purchases_per_user} por conta`}
                  {o.expires_at && ` · até ${new Date(o.expires_at).toLocaleDateString('pt-BR')}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => toggle(o)} title={o.is_active ? 'Pausar' : 'Ativar'} className="rounded-lg p-2 text-grape-200 hover:bg-white/5">{o.is_active ? <X size={16} /> : <Check size={16} />}</button>
                <button onClick={() => openEdit(o)} title="Editar" className="rounded-lg p-2 text-grape-200 hover:bg-white/5"><Pencil size={16} /></button>
                <button onClick={() => remove(o)} title="Excluir" className="rounded-lg p-2 text-red-300 hover:bg-white/5"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar oferta' : 'Nova oferta'} maxWidth="max-w-lg">
        <div className="space-y-3">
          <div><label className={label}>Nome</label><input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Combo Café Duplo" /></div>
          <div><label className={label}>Descrição (opcional)</label><textarea className={input} rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Preço (R$)</label><input className={input} inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="9,90" /></div>
            <div><label className={label}>Selo (opcional)</label><input className={input} value={form.badge_text} onChange={(e) => set('badge_text', e.target.value)} placeholder="Mais vendido" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={label}>Passe</label><select className={input} value={form.plan} onChange={(e) => set('plan', e.target.value)}>{Object.entries(PLANS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <div><label className={label}>Dantes</label><input className={input} type="number" min={0} value={form.dantes} onChange={(e) => set('dantes', e.target.value)} /></div>
            <div><label className={label}>Créditos de IA</label><input className={input} type="number" min={0} value={form.credits} onChange={(e) => set('credits', e.target.value)} /></div>
          </div>
          <div><label className={label}>Quem pode ver</label><select className={input} value={form.audience} onChange={(e) => set('audience', e.target.value)}>{Object.entries(AUDIENCE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          {form.audience === 'specific_users' && (
            <div><label className={label}>E-mails dos usuários (um por linha)</label><textarea className={input} rows={3} value={form.users} onChange={(e) => set('users', e.target.value)} /></div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Mín. dias de cadastro</label><input className={input} type="number" min={0} value={form.min_days} onChange={(e) => set('min_days', e.target.value)} placeholder="—" /></div>
            <div><label className={label}>Máx. dias de cadastro</label><input className={input} type="number" min={0} value={form.max_days} onChange={(e) => set('max_days', e.target.value)} placeholder="—" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={label}>Limite por conta</label><input className={input} type="number" min={1} value={form.max_purchases} onChange={(e) => set('max_purchases', e.target.value)} placeholder="Sem limite" /></div>
            <div><label className={label}>Válida até</label><input className={input} type="date" value={form.expires_at} onChange={(e) => set('expires_at', e.target.value)} /></div>
            <div><label className={label}>Ordem</label><input className={input} type="number" value={form.sort_order} onChange={(e) => set('sort_order', e.target.value)} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm text-grape-100"><input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Oferta ativa</label>
          <button onClick={save} disabled={saving} className="btn-primary inline-flex w-full items-center justify-center gap-2 disabled:opacity-50"><Tag size={16} /> {saving ? 'Salvando...' : 'Salvar oferta'}</button>
        </div>
      </Modal>
    </div>
  );
}
