// Meia-noite de Brasília em 1º de janeiro de 2027 (UTC-3).
export const NEW_YEAR_TARGET = Date.parse('2027-01-01T00:00:00-03:00');

export function getNewYearCountdown(now: number) {
  const remaining = Math.max(0, NEW_YEAR_TARGET - now);
  const seconds = Math.floor(remaining / 1000);
  return {
    year: 2027,
    done: remaining === 0,
    parts: [
      { value: Math.floor(seconds / 86400), label: 'Dias' },
      { value: Math.floor((seconds % 86400) / 3600), label: 'Horas' },
      { value: Math.floor((seconds % 3600) / 60), label: 'Min' },
      { value: seconds % 60, label: 'Seg' },
    ],
  };
}