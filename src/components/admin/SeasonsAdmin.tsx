import { useEffect, useState } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { supabase, type AlbumSeason, type CardPack } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal } from '@/components/Modal';
import { ImageUpload } from '@/components/ImageUpload';

type Form = Partial<AlbumSeason>;

const toLocal = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const fmt = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function SeasonsAdmin() {
  const { toast } = useToast();
  const [seasons, setSeasons] = useState<AlbumSeason[]>([]);
  const [packs, setPacks] = useState<CardPack[]>([]);
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [{ data: s }, { data: p }, { data: c }] = await Promise.all([
      supabase.from('album_seasons').select('*').order('starts_at', { ascending: false }),
      supabase.from('card_packs').select('*').order('name'),
      supabase.from('cards').select('season_id').not('season_id', 'is', null),
    ]);
    setSeasons((s as AlbumSeason[]) ?? []);
    setPacks((p as CardPack[]) ?? []);
    const m = new Map<string, number>();
    for (const row of (c as { season_id: string }[]) ?? []) m.set(row.season_id, (m.get(row.season_id) ?? 0) + 1);
    setCounts(m);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form?.name?.trim()) return toast('Informe o nome.', 'error');
    if (!form.starts_at || !form.ends_at) return toast('Informe início e fim.', 'error');
    if (new Date(form.ends_at) <= new Date(form.starts_at)) return toast('O fim precisa ser depois do início.', 'error');
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description ?? '',
      banner_url: form.banner_url ?? '',
      starts_at: new Date(form.starts_at).toISOString(),
      ends_at: new Date(form.ends_at).toISOString(),
      is_active: form.is_active ?? true,
      reward_dantes: Math.max(0, Number(form.reward_dantes) || 0),
      reward_credits: Math.max(0, Number(form.reward_credits) || 0),
      reward_pack_id: form.reward_pack_id || null,
      sort_order: Number(form.sort_order) || 0,
    };
    const { error } = form.id
      ? await supabase.from('album_seasons').update(payload).eq('id', form.id)
      : await supabase.from('album_seasons').insert(payload);
    setSaving(false);
    if (error) return toast('Erro ao salvar sessão.', 'error');
    toast('Sessão salva!', 'success');
    setForm(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Excluir esta sessão? As cartas dela voltam para a coleção principal.')) return;
    const { error } = await supabase.from('album_seasons').delete().eq('id', id);
    if (error) return toast('Erro ao excluir.', 'error');
    load();
  };

  const toggle = async (s: AlbumSeason) => {
    await supabase.from('album_seasons').update({ is_active: !s.is_active }).eq('id', s.id);
    load();
  };

  const status = (s: AlbumSeason) => {
    const now = Date.now();
    if (!s.is_active) return 'Pausada';
    if (new Date(s.starts_at).getTime() > now) return 'Agendada';
    if (new Date(s.ends_at).getTime() < now) return 'Encerrada';
    return 'Em campanha';
  };

  const prize = (s: AlbumSeason) => {
    const parts: string[] = [];
    if (s.reward_dantes > 0) parts.push(`${s.reward_dantes} Dantes`);
    if (s.reward_credits > 0) parts.push(`${s.reward_credits} créditos`);
    const pack = packs.find((p) => p.id === s.reward_pack_id);
    if (pack) parts.push(`Pack ${pack.name}`);
    return parts.length ? parts.join(' + ') : 'Sem prêmio';
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-grape-50">Sessões sazonais</h2>
        <button onClick={() => setForm({ is_active: true, reward_dantes: 0, reward_credits: 0, sort_order: 0 })} className="btn-primary"><Plus size={16} /> Nova sessão</button>
      </div>
      <p className="mb-4 text-xs text-grape-200/60">Durante a campanha, todo pack sai com 1 carta extra da sessão. Para colocar cartas numa sessão, escolha a sessão no cadastro da carta.</p>
      {seasons.length === 0 ? (
        <div className="card p-8 text-center text-grape-200/60">Nenhuma sessão cadastrada.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {seasons.map((s) => (
            <div key={s.id} className={`card p-4 ${s.is_active ? '' : 'opacity-50'}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-semibold text-grape-50">{s.name}</p>
                <span className="chip shrink-0 bg-white/10 text-[10px] text-grape-100">{status(s)}</span>
              </div>
              <p className="text-xs text-grape-200/60">{fmt(s.starts_at)} → {fmt(s.ends_at)}</p>
              <p className="text-xs text-grape-200/60">{counts.get(s.id) ?? 0} cartas · Prêmio: {prize(s)}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => toggle(s)} className="btn-ghost text-xs">{s.is_active ? 'Pausar' : 'Ativar'}</button>
                <button onClick={() => setForm(s)} aria-label="Editar" className="rounded-lg p-2 text-grape-200 hover:bg-white/10"><Pencil size={16} /></button>
                <button onClick={() => remove(s.id)} aria-label="Excluir" className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/10"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form && (
        <Modal open onClose={() => setForm(null)} title={form.id ? 'Editar sessão' : 'Nova sessão'} maxWidth="max-w-lg">
          <div className="space-y-4">
            <ImageUpload key={form.banner_url || 'new'} folder="seasons" label="Banner (opcional)" currentUrl={form.banner_url ?? ''} onUploaded={(url) => setForm({ ...form, banner_url: url })} />
            <div>
              <label className="label">Nome</label>
              <input className="input" value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Especial de Natal 2026" />
            </div>
            <div>
              <label className="label">Descrição</label>
              <input className="input" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Início</label>
                <input type="datetime-local" className="input" value={toLocal(form.starts_at)} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
              </div>
              <div>
                <label className="label">Fim</label>
                <input type="datetime-local" className="input" value={toLocal(form.ends_at)} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
              </div>
            </div>
            <p className="text-sm font-semibold text-grape-50">Prêmio ao completar</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Dantes</label>
                <input type="number" min={0} className="input" value={form.reward_dantes ?? 0} onChange={(e) => setForm({ ...form, reward_dantes: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Créditos de IA</label>
                <input type="number" min={0} className="input" value={form.reward_credits ?? 0} onChange={(e) => setForm({ ...form, reward_credits: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="label">Pack</label>
              <select className="input" value={form.reward_pack_id ?? ''} onChange={(e) => setForm({ ...form, reward_pack_id: e.target.value || null })}>
                <option value="">Sem pack</option>
                {packs.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.card_count} cartas)</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-grape-100">
              <input type="checkbox" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Ativa
            </label>
            <button onClick={save} disabled={saving} className="btn-primary w-full">{saving ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
