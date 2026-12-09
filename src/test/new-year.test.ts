import { describe, expect, it } from 'vitest';
import { getNewYearCountdown, NEW_YEAR_TARGET } from '@/lib/new-year';

describe('Contagem da virada de 2027', () => {
  it('termina exatamente à meia-noite de Brasília, não à meia-noite UTC', () => {
    expect(NEW_YEAR_TARGET).toBe(Date.UTC(2027, 0, 1, 3));
    expect(getNewYearCountdown(Date.UTC(2027, 0, 1))).toEqual({
      year: 2027, done: false,
      parts: [
        { value: 0, label: 'Dias' }, { value: 3, label: 'Horas' },
        { value: 0, label: 'Min' }, { value: 0, label: 'Seg' },
      ],
    });
  });

  it('calcula dias, horas, minutos e segundos a partir do instante atual', () => {
    expect(getNewYearCountdown(NEW_YEAR_TARGET - (86400 + 7200 + 180 + 4) * 1000).parts.map(part => part.value))
      .toEqual([1, 2, 3, 4]);
  });

  it('zera na virada e não reinicia para 2028 depois dela', () => {
    for (const now of [NEW_YEAR_TARGET, NEW_YEAR_TARGET + 86400000]) {
      const result = getNewYearCountdown(now);
      expect(result.done).toBe(true);
      expect(result.year).toBe(2027);
      expect(result.parts.map(part => part.value)).toEqual([0, 0, 0, 0]);
    }
  });
});