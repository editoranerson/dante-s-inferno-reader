import { describe, expect, it } from 'vitest';
import { formatAwardReference, getChapterBlocks, getChapterSlots } from '@/lib/characterAwards';

const chapters = (...numbers: number[]) => numbers.map((chapter_number) => ({ chapter_number }));

describe('Mural da Fama — blocos de capítulos', () => {
  it('mantém um único bloco quando há 39 capítulos premiados', () => {
    expect(getChapterBlocks(chapters(...Array.from({ length: 39 }, (_, i) => i + 1)))).toEqual([
      { start: 1, end: 40, label: 'Capítulos 1–40' },
    ]);
  });

  it('cria o segundo bloco automaticamente ao cadastrar o capítulo 41', () => {
    expect(getChapterBlocks(chapters(1, 41))).toEqual([
      { start: 1, end: 40, label: 'Capítulos 1–40' },
      { start: 41, end: 80, label: 'Capítulos 41–80' },
    ]);
  });

  it('acrescenta apenas a próxima moldura em interrogação', () => {
    expect(getChapterSlots(chapters(1), 1)).toEqual([1, 2]);
    expect(getChapterSlots(chapters(41), 41)).toEqual([41, 42]);
  });

  it('formata a referência mensal em português', () => {
    expect(formatAwardReference({ award_type: 'month', award_year: 2027, award_month: 1, chapter_number: null })).toBe(
      'Janeiro de 2027',
    );
  });
});
