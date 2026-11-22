import { describe, expect, it } from 'vitest';

import { formatarTempoRestante } from '@/acompanhamento/tempo-restante';

describe('formatarTempoRestante', () => {
  it.each([
    [15 * 60_000, '15:00'],
    [9 * 60_000 + 5_000, '09:05'],
    [59_001, '01:00'],
    [1_000, '00:01'],
    [1, '00:01'],
  ])('%i ms vira %s (arredonda para cima, para nao mostrar 00:00 antes da hora)', (ms, esperado) => {
    expect(formatarTempoRestante(ms)).toBe(esperado);
  });

  it('zero ou negativo vira null: o prazo terminou', () => {
    expect(formatarTempoRestante(0)).toBeNull();
    expect(formatarTempoRestante(-5_000)).toBeNull();
  });
});
