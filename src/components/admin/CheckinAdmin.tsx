import { useCallback, useEffect, useMemo, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CalendarCheck, Coins, Crown, Gift, Image, Package, Pencil, Plus, Search, Sparkles, Trash2, UserPlus, Zap } from 'lucide-react';
import { supabase, type Profile } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal } from '@/components/Modal';
import {
  PLAN_LABELS,
  chestItemName,
  loadCheckinCatalog,
  validateChestItem,
  validateDailyDays,
  type CheckinCatalog,
  type CheckinConfig,
  type CheckinDay,
  type CheckinPlan,
  type ChestItem,
  type ChestItemDraft,
  type ChestRewardType,
} from '@/lib/checkin';
import { cloneCheckinConfig } from '@/lib/checkin.functions';

const emptyCatalog: CheckinCatalog = { cards: [], packs: [], wallpapers: [] };
const emptyItem: ChestItemDraft = { reward_type: 'dantes', reference_id: null, plan: null, min_amount: 2, max_amount: 2, weight: 10 };

export function CheckinAdmin() {
  const { toast } = useToast();
  const cloneConfig = useServerFn(cloneCheckinConfig);
  const [configs, setConfigs] = useState<CheckinConfig[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [catalog, setCatalog] = useState<CheckinCatalog>(emptyCatalog);
  const [selectedId, setSelectedId] = useState('');
  const [days, setDays] = useState<CheckinDay[]>([]);
  const [items, setItems] = useState<ChestItem[]>([]);
  const [chestCount, setChestCount] = useState(2);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ChestItemDraft | null>(null);

  const selected = configs.find((config) => config.id === selectedId) ?? null;
  const profileName = useCallback((userId: string | null) => {
    if (!userId) return 'Regra geral';
    const profile = profiles.find((entry) => entry.id === userId);
    return profile?.full_name || profile?.email || 'Usuário personalizado';
  }, [profiles]);

  const load = useCallback(async (preferredId?: string) => {
    const [configResult, profileResult, catalogResult] = await Promise.all([
      supabase.from('daily_checkin_configs').select('*').order('created_at'),
      supabase.from('profiles').select('id,full_name,email').order('full_name'),
      loadCheckinCatalog(),
    ]);
    if (configResult.error) return toast(configResult.error.message, 'error');
    if (profileResult.error) return toast(profileResult.error.message, 'error');
    const nextConfigs = (configResult.data ?? []) as CheckinConfig[];
    setConfigs(nextConfigs);
    setProfiles((profileResult.data ?? []) as Profile[]);
    setCatalog(catalogResult);
    const nextId = preferredId ?? (nextConfigs.some((config) => config.id === selectedId) ? selectedId : nextConfigs.find((config) => config.user_id === null)?.id ?? nextConfigs[0]?.id ?? '');
    setSelectedId(nextId);
    setLoading(false);
  }, [selectedId, toast]);

  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedId) return;
    void (async () => {
      const [dayResult, itemResult] = await Promise.all([
        supabase.from('daily_checkin_days').select('id,config_id,day_number,dantes_amount,credits_amount').eq('config_id', selectedId).order('day_number'),
        supabase.from('daily_checkin_chest_items').select('id,config_id,reward_type,reference_id,plan,min_amount,max_amount,weight').eq('config_id', selectedId).order('created_at'),
      ]);
      if (dayResult.error || itemResult.error) return toast(dayResult.error?.message ?? itemResult.error?.message ?? 'Erro ao carregar regras.', 'error');
      setDays((dayResult.data ?? []) as CheckinDay[]);
      setItems((itemResult.data ?? []) as ChestItem[]);
    })();
  }, [selectedId, toast]);

  useEffect(() => { if (selected) setChestCount(selected.chest_item_count); }, [selected]);

  const filteredProfiles = useMemo(() => {
    const customIds = new Set(configs.map((config) => config.user_id).filter(Boolean));
    const query = search.trim().toLocaleLowerCase('pt-BR');
    return profiles.filter((profile) => !customIds.has(profile.id) && (!query || `${profile.full_name} ${profile.email ?? ''}`.toLocaleLowerCase('pt-BR').includes(query))).slice(0, 30);
  }, [configs, profiles, search]);

  const updateDay = (dayNumber: number, field: 'dantes_amount' | 'credits_amount', value: number) => {
    setDays((current) => current.map((day) => day.day_number === dayNumber ? { ...day, [field]: value } : day));
  };

  const saveRules = async () => {
    if (!selected) return;
    const validation = validateDailyDays(days);
    if (validation) return toast(validation, 'error');
    if (!Number.isInteger(chestCount) || chestCount < 1) return toast('O baú deve sortear pelo menos um item.', 'error');
    setSaving(true);
    const [configResult, dayResult] = await Promise.all([
      supabase.from('daily_checkin_configs').update({ chest_item_count: chestCount }).eq('id', selected.id),
      supabase.from('daily_checkin_days').upsert(days.map((day) => ({
        config_id: selected.id, day_number: day.day_number, dantes_amount: day.dantes_amount, credits_amount: day.credits_amount,
      })), { onConflict: 'config_id,day_number' }),
    ]);
    setSaving(false);
    if (configResult.error || dayResult.error) return toast(configResult.error?.message ?? dayResult.error?.message ?? 'Erro ao salvar.', 'error');
    toast('Regras do check-in salvas!', 'success');
    await load(selected.id);
  };

  const addCustom = async (userId: string) => {
    setSaving(true);
    try {
      const { configId } = await cloneConfig({ data: { userId } });
      setPickerOpen(false);
      setSearch('');
      await load(configId);
      toast('Regra personalizada criada a partir da configuração geral.', 'success');
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : 'Não foi possível criar a regra.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const removeCustom = async () => {
    if (!selected?.user_id || !confirm(`Remover a regra personalizada de ${profileName(selected.user_id)}? A conta voltará a usar a regra geral.`)) return;
    const { error } = await supabase.from('daily_checkin_configs').delete().eq('id', selected.id);
    if (error) return toast(error.message, 'error');
    setSelectedId('');
    await load();
    toast('Regra personalizada removida.', 'success');
  };

  const saveItem = async () => {
    if (!selected || !editing) return;
    const normalized: ChestItemDraft = {
      ...editing,
      reference_id: ['card', 'pack', 'wallpaper'].includes(editing.reward_type) ? editing.reference_id : null,
      plan: editing.reward_type === 'plan' ? editing.plan : null,
      min_amount: ['card', 'pack', 'wallpaper'].includes(editing.reward_type) ? 1 : editing.min_amount,
      max_amount: ['card', 'pack', 'wallpaper'].includes(editing.reward_type) ? 1 : editing.max_amount,
    };
    const validation = validateChestItem(normalized);
    if (validation) return toast(validation, 'error');
    setSaving(true);
    const payload = {
      config_id: selected.id,
      reward_type: normalized.reward_type,
      reference_id: normalized.reference_id,
      plan: normalized.plan,
      min_amount: normalized.min_amount,
      max_amount: normalized.max_amount,
      weight: normalized.weight,
    };
    const { error } = editing.id
      ? await supabase.from('daily_checkin_chest_items').update(payload).eq('id', editing.id)
      : await supabase.from('daily_checkin_chest_items').insert(payload);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    setEditing(null);
    toast('Prêmio do baú salvo!', 'success');
    const { data } = await supabase.from('daily_checkin_chest_items').select('id,config_id,reward_type,reference_id,plan,min_amount,max_amount,weight').eq('config_id', selected.id).order('created_at');
    setItems((data ?? []) as ChestItem[]);
  };

  const removeItem = async (id: string) => {
    if (!confirm('Remover este prêmio do baú?')) return;
    const { error } = await supabase.from('daily_checkin_chest_items').delete().eq('id', id);
    if (error) return toast(error.message, 'error');
    setItems((current) => current.filter((item) => item.id !== id));
  };

  if (loading) return <div className="card p-10 text-center text-grape-200/60">Carregando check-in...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-grape-50"><CalendarCheck className="text-gold-400" /> Check-in diário</h2>
          <p className="mt-1 text-sm text-grape-200/60">Configure o ciclo geral ou crie uma sequência exclusiva para uma conta.</p>
        </div>
        <button onClick={() => setPickerOpen(true)} className="btn-primary py-2"><UserPlus size={16} /> Regra para usuário</button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {configs.map((config) => (
          <button key={config.id} onClick={() => setSelectedId(config.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${selectedId === config.id ? 'bg-gold-400 text-ink-950' : 'border border-white/10 bg-white/5 text-grape-200/70 hover:bg-white/10'}`}>
            {config.user_id === null && <Sparkles size={13} className="mr-1.5 inline" />}{profileName(config.user_id)}
          </button>
        ))}
      </div>

      {selected && (
        <>
          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h3 className="font-display text-xl font-semibold text-grape-50">{profileName(selected.user_id)}</h3><p className="text-xs text-grape-200/50">Dias comuns: somente Dantes e créditos de IA.</p></div>
              {selected.user_id && <button onClick={() => void removeCustom()} className="btn-ghost px-3 py-2 text-xs text-rose-300"><Trash2 size={14} /> Remover regra</button>}
            </div>
            {days.length !== 6 ? <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">Esta regra está incompleta. Recrie a personalizada ou restaure os seis dias no banco.</p> : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {days.map((day) => (
                  <div key={day.day_number} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                    <p className="mb-3 font-display text-lg font-semibold text-gold-400">Dia {day.day_number}</p>
                    <div className="grid grid-cols-2 gap-3">
                      <label><span className="label flex items-center gap-1"><Coins size={12} /> Dantes</span><input type="number" min={0} step={1} className="input" value={day.dantes_amount} onChange={(event) => updateDay(day.day_number, 'dantes_amount', Number(event.target.value))} /></label>
                      <label><span className="label flex items-center gap-1"><Zap size={12} /> Créditos</span><input type="number" min={0} step={1} className="input" value={day.credits_amount} onChange={(event) => updateDay(day.day_number, 'credits_amount', Number(event.target.value))} /></label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><h3 className="flex items-center gap-2 font-display text-xl font-semibold text-grape-50"><Gift className="text-gold-400" /> Baú do 7º dia</h3><p className="mt-1 text-xs text-grape-200/50">Os itens são sorteados sem repetir a mesma entrada no mesmo baú.</p></div>
              <label className="w-full sm:w-52"><span className="label">Itens sorteados por baú</span><input type="number" min={1} step={1} className="input" value={chestCount} onChange={(event) => setChestCount(Number(event.target.value))} /></label>
            </div>
            <button onClick={() => void saveRules()} disabled={saving || days.length !== 6} className="btn-primary mt-5">{saving ? 'Salvando...' : 'Salvar dias e quantidade do baú'}</button>

            <div className="my-6 border-t border-white/10" />
            <div className="mb-4 flex items-center justify-between gap-3"><div><h4 className="font-semibold text-grape-50">Prêmios possíveis</h4><p className="text-xs text-grape-200/50">Peso maior significa mais chance no sorteio. Café não entra no baú.</p></div><button onClick={() => setEditing({ ...emptyItem })} className="btn-ghost px-3 py-2 text-xs"><Plus size={14} /> Adicionar prêmio</button></div>
            {items.length === 0 ? <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-grape-200/60">Nenhum prêmio no baú. Adicione ao menos um para liberar o 7º dia.</div> : (
              <div className="space-y-2">
                {items.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-3">
                    <RewardIcon type={item.reward_type} />
                    <div className="min-w-0 flex-1"><p className="font-semibold text-grape-50">{chestItemName(item, catalog)}</p><p className="text-xs text-grape-200/50">{['dantes', 'credits', 'plan'].includes(item.reward_type) ? `${item.min_amount === item.max_amount ? item.min_amount : `${item.min_amount} a ${item.max_amount}`}${item.reward_type === 'plan' ? ' dias' : item.reward_type === 'dantes' ? ' Dantes' : ' créditos'} · ` : ''}Peso {item.weight}</p></div>
                    <button onClick={() => setEditing({ ...item })} aria-label="Editar prêmio" className="rounded-lg p-2 text-grape-200 hover:bg-white/10"><Pencil size={16} /></button>
                    <button onClick={() => void removeItem(item.id)} aria-label="Excluir prêmio" className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/10"><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {pickerOpen && (
        <Modal open onClose={() => setPickerOpen(false)} title="Criar regra personalizada" maxWidth="max-w-lg">
          <label className="relative block"><Search size={17} className="absolute left-3 top-3.5 text-grape-200/40" /><input autoFocus className="input pl-10" placeholder="Buscar por nome ou e-mail" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <p className="mt-2 text-xs text-grape-200/50">A nova regra copia os seis dias e todos os prêmios da configuração geral.</p>
          <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {filteredProfiles.length === 0 ? <p className="p-6 text-center text-sm text-grape-200/60">Nenhuma conta disponível para personalizar.</p> : filteredProfiles.map((profile) => (
              <button key={profile.id} disabled={saving} onClick={() => void addCustom(profile.id)} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:border-gold-400/40 hover:bg-gold-400/5 disabled:opacity-50">
                <UserPlus size={17} className="text-gold-400" /><span className="min-w-0"><span className="block truncate font-semibold text-grape-50">{profile.full_name}</span><span className="block truncate text-xs text-grape-200/50">{profile.email}</span></span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {editing && selected && (
        <Modal open onClose={() => setEditing(null)} title={editing.id ? 'Editar prêmio do baú' : 'Novo prêmio do baú'} maxWidth="max-w-lg">
          <div className="space-y-4">
            <label className="block"><span className="label">Tipo de prêmio</span><select className="input" value={editing.reward_type} onChange={(event) => { const type = event.target.value as ChestRewardType; setEditing({ ...emptyItem, id: editing.id, reward_type: type, min_amount: ['card', 'pack', 'wallpaper'].includes(type) ? 1 : type === 'dantes' ? 2 : 1, max_amount: ['card', 'pack', 'wallpaper'].includes(type) ? 1 : type === 'dantes' ? 2 : 1 }); }}>
              <option value="dantes">Dantes</option><option value="credits">Créditos de IA</option><option value="card">Carta do álbum</option><option value="pack">Pack de cartas</option><option value="wallpaper">Fundo do chat</option><option value="plan">Dias de plano</option>
            </select></label>
            {editing.reward_type === 'card' && <ReferenceSelect label="Carta" value={editing.reference_id} options={catalog.cards.map((card) => ({ id: card.id, label: `#${card.number} ${card.name}` }))} onChange={(reference_id) => setEditing({ ...editing, reference_id })} />}
            {editing.reward_type === 'pack' && <ReferenceSelect label="Pack" value={editing.reference_id} options={catalog.packs.map((pack) => ({ id: pack.id, label: `${pack.name} (${pack.card_count} cartas)` }))} onChange={(reference_id) => setEditing({ ...editing, reference_id })} />}
            {editing.reward_type === 'wallpaper' && <ReferenceSelect label="Fundo do chat" value={editing.reference_id} options={catalog.wallpapers.map((wallpaper) => ({ id: wallpaper.id, label: wallpaper.name }))} onChange={(reference_id) => setEditing({ ...editing, reference_id })} />}
            {editing.reward_type === 'plan' && <label className="block"><span className="label">Plano concedido</span><select className="input" value={editing.plan ?? ''} onChange={(event) => setEditing({ ...editing, plan: event.target.value as CheckinPlan })}><option value="">Selecione</option>{Object.entries(PLAN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
            {['dantes', 'credits', 'plan'].includes(editing.reward_type) && <div className="grid grid-cols-2 gap-3"><label><span className="label">Mínimo{editing.reward_type === 'plan' ? ' de dias' : ''}</span><input type="number" min={1} step={1} className="input" value={editing.min_amount} onChange={(event) => setEditing({ ...editing, min_amount: Number(event.target.value) })} /></label><label><span className="label">Máximo{editing.reward_type === 'plan' ? ' de dias' : ''}</span><input type="number" min={1} step={1} className="input" value={editing.max_amount} onChange={(event) => setEditing({ ...editing, max_amount: Number(event.target.value) })} /></label></div>}
            <label className="block"><span className="label">Peso no sorteio (1 a 1000)</span><input type="number" min={1} max={1000} step={1} className="input" value={editing.weight} onChange={(event) => setEditing({ ...editing, weight: Number(event.target.value) })} /><span className="mt-1 block text-xs text-grape-200/50">Exemplo: peso 70 tem mais chance que peso 30.</span></label>
            <button onClick={() => void saveItem()} disabled={saving} className="btn-primary w-full">{saving ? 'Salvando...' : 'Salvar prêmio'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function RewardIcon({ type }: { type: ChestRewardType }) {
  const className = 'shrink-0 text-gold-400';
  if (type === 'dantes') return <Coins size={20} className={className} />;
  if (type === 'credits') return <Zap size={20} className="shrink-0 text-sky2-400" />;
  if (type === 'card') return <Sparkles size={20} className={className} />;
  if (type === 'pack') return <Package size={20} className={className} />;
  if (type === 'wallpaper') return <Image size={20} className={className} />;
  return <Crown size={20} className="shrink-0 text-rose-400" />;
}

function ReferenceSelect({ label, value, options, onChange }: { label: string; value: string | null; options: { id: string; label: string }[]; onChange: (value: string) => void }) {
  return <label className="block"><span className="label">{label}</span><select className="input" value={value ?? ''} onChange={(event) => onChange(event.target.value)}><option value="">Selecione</option>{options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>;
}
