import type { CharacterAward, CharacterAwardType } from './supabase';

export const CHAPTER_BLOCK_SIZE = 40;

export const AWARD_TYPE_LABELS: Record<CharacterAwardType, string> = {
  year: 'Melhor do Ano',
  month: 'Personagem do Mês',
  chapter: 'Personagem do Capítulo',
};

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export interface ChapterBlock {
  start: number;
  end: number;
  label: string;
}

type ChapterAward = Pick<CharacterAward, 'chapter_number'>;

export function getChapterBlocks(awards: ChapterAward[]): ChapterBlock[] {
  const maxChapter = awards.reduce((max, award) => Math.max(max, award.chapter_number ?? 0), 0);
  if (maxChapter < 1) return [];

  const blockCount = Math.floor((maxChapter - 1) / CHAPTER_BLOCK_SIZE) + 1;
  return Array.from({ length: blockCount }, (_, index) => {
    const start = index * CHAPTER_BLOCK_SIZE + 1;
    const end = start + CHAPTER_BLOCK_SIZE - 1;
    return { start, end, label: `Capítulos ${start}–${end}` };
  });
}

export function getChapterSlots(awards: ChapterAward[], blockStart: number): number[] {
  const maxChapter = awards.reduce((max, award) => Math.max(max, award.chapter_number ?? 0), 0);
  if (maxChapter < 1) return [];

  const start = Math.max(1, blockStart);
  const end = Math.min(start + CHAPTER_BLOCK_SIZE - 1, maxChapter + 1);
  if (end < start) return [];
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

export function formatAwardReference(
  award: Pick<CharacterAward, 'award_type' | 'award_year' | 'award_month' | 'chapter_number'>,
): string {
  if (award.award_type === 'year') return award.award_year ? `Ano ${award.award_year}` : 'Ano não informado';
  if (award.award_type === 'month') {
    const month = award.award_month ? MONTH_NAMES[award.award_month - 1] : undefined;
    return month && award.award_year ? `${month} de ${award.award_year}` : 'Mês não informado';
  }
  return award.chapter_number ? `Capítulo ${award.chapter_number}` : 'Capítulo não informado';
}
