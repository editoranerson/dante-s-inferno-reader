import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import { supabase, type Character, type CharacterAward, type CharacterAwardType } from '@/lib/supabase';
import { AWARD_TYPE_LABELS, MONTH_NAMES, formatAwardReference } from '@/lib/characterAwards';
import { useToast } from '@/components/Toast';
import { Modal } from '@/components/Modal';

type AwardFilter = 'all' | CharacterAwardType;

interface AwardForm {
  id?: string;
  award_type: CharacterAwardType;
  character_id: string;
  award_year: string;
  award_month: string;
  chapter_number: string;
  reason: string;
}

const FILTERS: { id: AwardFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'year', label: AWARD_TYPE_LABELS.year },
  { id: 'month', label: AWARD_TYPE_LABELS.month },
  { id: 'chapter', label: AWARD_TYPE_LABELS.chapter },
];

function emptyForm(): AwardForm {
  return {
    award_type: 'year',
    character_id: '',
    award_year: String(new Date().getFullYear()),
    award_month: '1',
    chapter_number: '1',
    reason: '',
  };
}

function toForm(award: CharacterAward): AwardForm {
  return {
    id: award.id,
    award_type: award.award_type,
    character_id: award.character_id,
    award_year: award.award_year ? String(award.award_year) : String(new Date().getFullYear()),
    award_month: award.award_month ? String(award.award_month) : '1',
    chapter_number: award.chapter_number ? String(award.chapter_number) : '1',
    reason: award.reason ?? '',
  };
}

export function AwardsAdmin() {
  const { toast } = useToast();
  const [awards, setAwards] = useState<CharacterAward[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [filter, setFilter] = useState<AwardFilter>('all');
  const [form, setForm] = useState<AwardForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [awardsResult, charactersResult] = await Promise.all([
      supabase.from('character_awards').select('*').order('created_at', { ascending: false }),
      supabase.from('characters').select('*').order('sort_order', { ascending: true }),
    ]);
    setAwards((awardsResult.data as CharacterAward[]) ?? []);
    setCharacters((charactersResult.data as Character[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const characterById = useMemo(
    () => new Map(characters.map((character) => [character.id, character])),
    [characters],
  );
  const visibleAwards = filter === 'all' ? awards : awards.filter((award) => award.award_type === filter);

  const save = async () => {
    if (!form) return;
    if (!form.character_id) return toast('Escolha um personagem.', 'error');

    const year = Number(form.award_year);
    const month = Number(form.award_month);
    const chapter = Number(form.chapter_number);

    if (form.award_type !== 'chapter' && (!Number.isInteger(year) || year < 2000 || year > 2100)) {
      return toast('Informe um ano válido.', 'error');
    }
    if (form.award_type === 'month' && (!Number.isInteger(month) || month < 1 || month > 12)) {
      return toast('Escolha um mês válido.', 'error');
    }
    if (form.award_type === 'chapter' && (!Number.isInteger(chapter) || chapter < 1)) {
      return toast('Informe um número de capítulo válido.', 'error');
    }

    const payload = {
      award_type: form.award_type,
      character_id: form.character_id,
      award_year: form.award_type === 'chapter' ? null : year,
      award_month: form.award_type === 'month' ? month : null,
      chapter_number: form.award_type === 'chapter' ? chapter : null,
      reason: form.reason.trim() || null,
    };

    setSaving(true);
    const { error } = form.id
      ? await supabase.from('character_awards').update(payload).eq('id', form.id)
      : await supabase.from('character_awards').insert(payload);
    setSaving(false);

    if (error) {
      if (error.code === '23505') return toast('Já existe um vencedor para esse ano, mês ou capítulo.', 'error');
      return toast('Erro ao salvar destaque.', 'error');
    }

    toast('Destaque salvo!', 'success');
    setForm(null);
    await load();
  };

  const remove = async (award: CharacterAward) => {
    const character = characterById.get(award.character_id);
    if (!confirm(`Excluir o destaque de ${character?.name ?? 'este personagem'}?`)) return;
    const { error } = await supabase.from('character_awards').delete().eq('id', award.id);
    if (error) return toast('Erro ao excluir destaque.', 'error');
    toast('Destaque excluído.', 'success');
    await load();
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-grape-50">
            <Trophy size={20} className="text-gold-400" /> Mural da Fama
          </h2>
          <p className="mt-1 text-xs text-grape-200/60">Os destaques reutilizam automaticamente o nome e a foto do personagem.</p>
        </div>
        <button onClick={() => setForm(emptyForm())} className="btn-primary shrink-0">
          <Plus size={16} /> Novo destaque
        </button>
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            onClick={() => setFilter(item.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
              filter === item.id
                ? 'bg-gradient-to-r from-grape-500 to-rose-500 text-white'
                : 'border border-white/10 bg-white/5 text-grape-200/70 hover:bg-white/10'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-8 text-center text-grape-200/60">Carregando...</div>
      ) : visibleAwards.length === 0 ? (
        <div className="card p-8 text-center text-grape-200/60">
          {awards.length === 0 ? 'Nenhum destaque cadastrado.' : 'Nenhum destaque neste filtro.'}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAwards.map((award) => {
            const character = characterById.get(award.character_id);
            return (
              <article key={award.id} className="card flex gap-3 p-4">
                {character?.photo_url ? (
                  <img
                    src={character.photo_url}
                    alt=""
                    width={64}
                    height={80}
                    className="h-20 w-16 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="h-20 w-16 shrink-0 rounded-lg bg-ink-700" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                    {AWARD_TYPE_LABELS[award.award_type]}
                  </p>
                  <h3 className="mt-1 truncate font-semibold text-grape-50">{character?.name ?? 'Personagem'}</h3>
                  <p className="mt-0.5 text-xs text-grape-200/60">{formatAwardReference(award)}</p>
                  {award.reason?.trim() && <p className="mt-2 line-clamp-2 text-xs text-grape-100/60">{award.reason}</p>}
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setForm(toForm(award))}
                      aria-label="Editar destaque"
                      className="rounded-lg p-2 text-grape-200 hover:bg-white/10"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => void remove(award)}
                      aria-label="Excluir destaque"
                      className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/10"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && (
        <Modal open onClose={() => setForm(null)} title={form.id ? 'Editar destaque' : 'Novo destaque'} maxWidth="max-w-lg">
          <div className="space-y-4">
            {characters.length === 0 && (
              <p className="rounded-xl border border-gold-400/25 bg-gold-400/10 p-3 text-sm text-gold-400">
                Cadastre um personagem na aba Personagens antes de criar o destaque.
              </p>
            )}
            <div>
              <label htmlFor="award-type" className="label">Tipo de destaque</label>
              <select
                id="award-type"
                className="input"
                value={form.award_type}
                onChange={(event) => setForm({ ...form, award_type: event.target.value as CharacterAwardType })}
              >
                <option value="year">{AWARD_TYPE_LABELS.year}</option>
                <option value="month">{AWARD_TYPE_LABELS.month}</option>
                <option value="chapter">{AWARD_TYPE_LABELS.chapter}</option>
              </select>
            </div>
            <div>
              <label htmlFor="award-character" className="label">Personagem</label>
              <select
                id="award-character"
                className="input"
                value={form.character_id}
                onChange={(event) => setForm({ ...form, character_id: event.target.value })}
              >
                <option value="">Selecione um personagem</option>
                {characters.map((character) => (
                  <option key={character.id} value={character.id}>{character.name}</option>
                ))}
              </select>
            </div>

            {form.award_type !== 'chapter' && (
              <div>
                <label htmlFor="award-year" className="label">Ano</label>
                <input
                  id="award-year"
                  type="number"
                  min={2000}
                  max={2100}
                  className="input"
                  value={form.award_year}
                  onChange={(event) => setForm({ ...form, award_year: event.target.value })}
                />
              </div>
            )}

            {form.award_type === 'month' && (
              <div>
                <label htmlFor="award-month" className="label">Mês</label>
                <select
                  id="award-month"
                  className="input"
                  value={form.award_month}
                  onChange={(event) => setForm({ ...form, award_month: event.target.value })}
                >
                  {MONTH_NAMES.map((month, index) => (
                    <option key={month} value={index + 1}>{month}</option>
                  ))}
                </select>
              </div>
            )}

            {form.award_type === 'chapter' && (
              <div>
                <label htmlFor="award-chapter" className="label">Número do capítulo</label>
                <input
                  id="award-chapter"
                  type="number"
                  min={1}
                  step={1}
                  className="input"
                  value={form.chapter_number}
                  onChange={(event) => setForm({ ...form, chapter_number: event.target.value })}
                />
              </div>
            )}

            <div>
              <label htmlFor="award-reason" className="label">Motivo do destaque (opcional)</label>
              <textarea
                id="award-reason"
                className="input min-h-24 resize-y"
                value={form.reason}
                onChange={(event) => setForm({ ...form, reason: event.target.value })}
                placeholder="Por que esse personagem mereceu o destaque?"
              />
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button onClick={() => setForm(null)} className="btn-ghost">Cancelar</button>
              <button onClick={() => void save()} disabled={saving} className="btn-primary">
                {saving ? 'Salvando...' : 'Salvar destaque'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
