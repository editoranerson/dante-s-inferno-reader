import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarDays, HelpCircle, Sparkles, Trophy } from 'lucide-react';
import { supabase, type Character, type CharacterAward } from '@/lib/supabase';
import { Modal } from '@/components/Modal';
import {
  AWARD_TYPE_LABELS,
  formatAwardReference,
  getChapterBlocks,
  getChapterSlots,
} from '@/lib/characterAwards';

type FrameVariant = 'gold' | 'gradient';

function AwardFrame({
  character,
  variant,
  priority = false,
}: {
  character?: Character;
  variant: FrameVariant;
  priority?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-1.5 shadow-glow ${
        variant === 'gold'
          ? 'bg-gradient-to-br from-gold-400 via-gold-500 to-gold-400 ring-2 ring-gold-400/40'
          : 'bg-gradient-to-br from-grape-500 via-rose-500 to-grape-600'
      }`}
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-ink-800">
        {character?.photo_url ? (
          <img
            src={character.photo_url}
            alt={character.name}
            width={480}
            height={640}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Sparkles size={36} className="text-grape-200/50" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/35 via-transparent to-white/10" />
      </div>
    </div>
  );
}

function WinnerCard({
  award,
  character,
  variant,
  priority = false,
}: {
  award: CharacterAward;
  character?: Character;
  variant: FrameVariant;
  priority?: boolean;
}) {
  return (
    <article className="mx-auto w-full max-w-xs">
      <AwardFrame character={character} variant={variant} priority={priority} />
      <div className="mt-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-grape-200/60">
          {formatAwardReference(award)}
        </p>
        <h3 className="mt-1 font-display text-2xl font-semibold text-grape-50">
          {character?.name ?? 'Personagem'}
        </h3>
        {award.reason?.trim() && (
          <p className="mt-3 text-sm leading-relaxed text-grape-100/75">{award.reason}</p>
        )}
      </div>
    </article>
  );
}

function EmptySection({ text }: { text: string }) {
  return <div className="card p-8 text-center text-sm text-grape-200/60">{text}</div>;
}

export function MuralDaFamaPage() {
  const [awards, setAwards] = useState<CharacterAward[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonthYear, setSelectedMonthYear] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [chapterBlockStart, setChapterBlockStart] = useState(1);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    const [awardsResult, charactersResult] = await Promise.all([
      supabase.from('character_awards').select('*'),
      supabase.from('characters').select('*').order('sort_order', { ascending: true }),
    ]);
    if (awardsResult.error || charactersResult.error) {
      setLoadError(true);
    } else {
      setAwards((awardsResult.data as CharacterAward[]) ?? []);
      setCharacters((charactersResult.data as Character[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const characterById = useMemo(
    () => new Map(characters.map((character) => [character.id, character])),
    [characters],
  );

  const yearAwards = useMemo(
    () =>
      awards
        .filter((award) => award.award_type === 'year')
        .sort((a, b) => (b.award_year ?? 0) - (a.award_year ?? 0)),
    [awards],
  );
  const yearOptions = useMemo(
    () => [...new Set(yearAwards.map((award) => award.award_year).filter((year): year is number => !!year))],
    [yearAwards],
  );
  const activeYear = selectedYear && yearOptions.includes(selectedYear) ? selectedYear : yearOptions[0] ?? null;
  const yearAward = yearAwards.find((award) => award.award_year === activeYear) ?? null;

  const monthAwards = useMemo(
    () => awards.filter((award) => award.award_type === 'month'),
    [awards],
  );
  const monthYearOptions = useMemo(
    () =>
      [...new Set(monthAwards.map((award) => award.award_year).filter((year): year is number => !!year))]
        .sort((a, b) => b - a),
    [monthAwards],
  );
  const activeMonthYear =
    selectedMonthYear && monthYearOptions.includes(selectedMonthYear)
      ? selectedMonthYear
      : monthYearOptions[0] ?? null;
  const monthOptions = useMemo(
    () =>
      [
        ...new Set(
          monthAwards
            .filter((award) => award.award_year === activeMonthYear)
            .map((award) => award.award_month)
            .filter((month): month is number => !!month),
        ),
      ].sort((a, b) => a - b),
    [monthAwards, activeMonthYear],
  );
  const activeMonth =
    selectedMonth && monthOptions.includes(selectedMonth) ? selectedMonth : monthOptions[0] ?? null;
  const monthAward =
    monthAwards.find(
      (award) => award.award_year === activeMonthYear && award.award_month === activeMonth,
    ) ?? null;

  const chapterAwards = useMemo(
    () =>
      awards
        .filter((award) => award.award_type === 'chapter')
        .sort((a, b) => (a.chapter_number ?? 0) - (b.chapter_number ?? 0)),
    [awards],
  );
  const chapterBlocks = useMemo(() => getChapterBlocks(chapterAwards), [chapterAwards]);
  const activeBlockStart = chapterBlocks.some((block) => block.start === chapterBlockStart)
    ? chapterBlockStart
    : chapterBlocks[0]?.start ?? 1;
  const chapterSlots = useMemo(
    () => getChapterSlots(chapterAwards, activeBlockStart),
    [chapterAwards, activeBlockStart],
  );
  const chapterAwardByNumber = useMemo(
    () => new Map(chapterAwards.map((award) => [award.chapter_number, award])),
    [chapterAwards],
  );
  const selectedChapterAward = chapterAwards.find((award) => award.id === selectedChapterId) ?? null;
  const selectedChapterCharacter = selectedChapterAward
    ? characterById.get(selectedChapterAward.character_id)
    : undefined;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-grape-400 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-12 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-400">
          <Trophy size={14} /> Quadro de honra do universo
        </div>
        <h1 className="font-display text-4xl font-semibold text-grape-50 sm:text-5xl">Mural da Fama</h1>
        <p className="mt-3 text-grape-100/70">Os personagens que brilharam no ano, no mês e em cada capítulo.</p>
      </div>

      {loadError ? (
        <div className="card mx-auto max-w-md p-8 text-center">
          <p className="text-grape-100/75">Não foi possível carregar o mural agora.</p>
          <button onClick={() => void load()} className="btn-primary mt-4">Tentar novamente</button>
        </div>
      ) : (
        <>
          <section className="mb-14" aria-labelledby="melhor-do-ano">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-gold-400">
                  <Trophy size={18} />
                  <span className="text-xs font-semibold uppercase tracking-widest">Premiação anual</span>
                </div>
                <h2 id="melhor-do-ano" className="font-display text-2xl font-semibold text-grape-50 sm:text-3xl">
                  {AWARD_TYPE_LABELS.year}
                </h2>
              </div>
              {yearOptions.length > 0 && (
                <label className="flex items-center gap-2 text-sm text-grape-200/70">
                  Ano
                  <select
                    aria-label="Ano do Melhor do Ano"
                    className="input w-auto min-w-28 py-2"
                    value={activeYear ?? ''}
                    onChange={(event) => setSelectedYear(Number(event.target.value))}
                  >
                    {yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
              )}
            </div>
            {yearAward ? (
              <WinnerCard
                award={yearAward}
                character={characterById.get(yearAward.character_id)}
                variant="gold"
                priority
              />
            ) : (
              <EmptySection text="Nenhum Melhor do Ano cadastrado ainda." />
            )}
          </section>

          <section className="mb-14" aria-labelledby="personagem-do-mes">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-rose-300">
                  <CalendarDays size={18} />
                  <span className="text-xs font-semibold uppercase tracking-widest">Destaque mensal</span>
                </div>
                <h2 id="personagem-do-mes" className="font-display text-2xl font-semibold text-grape-50 sm:text-3xl">
                  {AWARD_TYPE_LABELS.month}
                </h2>
              </div>
              {monthYearOptions.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 text-sm text-grape-200/70">
                    Ano
                    <select
                      aria-label="Ano do Personagem do Mês"
                      className="input w-auto min-w-28 py-2"
                      value={activeMonthYear ?? ''}
                      onChange={(event) => setSelectedMonthYear(Number(event.target.value))}
                    >
                      {monthYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-grape-200/70">
                    Mês
                    <select
                      aria-label="Mês do Personagem do Mês"
                      className="input w-auto min-w-36 py-2"
                      value={activeMonth ?? ''}
                      onChange={(event) => setSelectedMonth(Number(event.target.value))}
                    >
                      {monthOptions.map((month) => {
                        const award = monthAwards.find(
                          (item) => item.award_year === activeMonthYear && item.award_month === month,
                        );
                        return (
                          <option key={month} value={month}>
                            {award ? formatAwardReference(award).split(' de ')[0] : month}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </div>
              )}
            </div>
            {monthAward ? (
              <WinnerCard
                award={monthAward}
                character={characterById.get(monthAward.character_id)}
                variant="gradient"
              />
            ) : (
              <EmptySection text="Nenhum Personagem do Mês cadastrado ainda." />
            )}
          </section>

          <section aria-labelledby="personagem-do-capitulo">
            <div className="mb-6">
              <div className="mb-2 flex items-center gap-2 text-grape-300">
                <BookOpen size={18} />
                <span className="text-xs font-semibold uppercase tracking-widest">Galeria dos capítulos</span>
              </div>
              <h2 id="personagem-do-capitulo" className="font-display text-2xl font-semibold text-grape-50 sm:text-3xl">
                {AWARD_TYPE_LABELS.chapter}
              </h2>
              <p className="mt-2 text-sm text-grape-100/65">Clique em uma moldura para ler o motivo do destaque.</p>
            </div>

            {chapterBlocks.length > 1 && (
              <div className="mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="Blocos de capítulos">
                {chapterBlocks.map((block) => (
                  <button
                    key={block.start}
                    onClick={() => setChapterBlockStart(block.start)}
                    className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      activeBlockStart === block.start
                        ? 'bg-gradient-to-r from-grape-500 to-rose-500 text-white'
                        : 'border border-white/10 bg-white/5 text-grape-200/70 hover:bg-white/10'
                    }`}
                  >
                    {block.label}
                  </button>
                ))}
              </div>
            )}

            {chapterSlots.length === 0 ? (
              <EmptySection text="Nenhum Personagem do Capítulo cadastrado ainda." />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-5">
                {chapterSlots.map((chapterNumber) => {
                  const award = chapterAwardByNumber.get(chapterNumber);
                  if (!award) {
                    return (
                      <div key={`pending-${chapterNumber}`} className="text-center opacity-70">
                        <div className="rounded-2xl bg-gradient-to-br from-grape-500/50 to-rose-500/50 p-1.5">
                          <div className="flex aspect-[3/4] items-center justify-center rounded-xl border border-dashed border-white/20 bg-ink-800/80">
                            <span className="font-display text-6xl text-grape-200/45">?</span>
                          </div>
                        </div>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-grape-200/55">
                          Capítulo {chapterNumber}
                        </p>
                        <p className="mt-1 text-sm text-grape-100/50">Em breve</p>
                      </div>
                    );
                  }

                  const character = characterById.get(award.character_id);
                  return (
                    <button
                      key={award.id}
                      onClick={() => setSelectedChapterId(award.id)}
                      className="group text-center"
                      aria-label={`Abrir destaque do capítulo ${chapterNumber}`}
                    >
                      <div className="transition-transform duration-200 group-hover:-translate-y-1">
                        <AwardFrame character={character} variant="gradient" />
                      </div>
                      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-grape-200/55">
                        Capítulo {chapterNumber}
                      </p>
                      <p className="mt-1 truncate font-display text-lg font-semibold text-grape-50 group-hover:text-rose-200">
                        {character?.name ?? 'Personagem'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <Modal
        open={!!selectedChapterAward}
        onClose={() => setSelectedChapterId(null)}
        title={selectedChapterAward ? formatAwardReference(selectedChapterAward) : undefined}
        maxWidth="max-w-md"
      >
        {selectedChapterAward && (
          <div>
            <div className="mx-auto max-w-[220px]">
              <AwardFrame character={selectedChapterCharacter} variant="gradient" />
            </div>
            <h3 className="mt-5 text-center font-display text-2xl font-semibold text-grape-50">
              {selectedChapterCharacter?.name ?? 'Personagem'}
            </h3>
            {selectedChapterAward.reason?.trim() && (
              <p className="mt-4 text-center text-sm leading-relaxed text-grape-100/75">
                {selectedChapterAward.reason}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
