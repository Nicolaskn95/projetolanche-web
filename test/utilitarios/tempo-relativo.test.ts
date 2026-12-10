import { describe, expect, it } from 'vitest';

import { tempoRelativo } from '@/utilitarios/tempo-relativo';

const CRIADO = '2026-11-21T20:00:00.000Z';
const depois = (ms: number) => Date.parse(CRIADO) + ms;

describe('tempoRelativo (S4-16)', () => {
  it.each([
    [0, 'agora'],
    [59_999, 'agora'],
    [60_000, 'há 1 min'],
    [59 * 60_000 + 59_999, 'há 59 min'],
    [60 * 60_000, 'há 1 h'],
    [125 * 60_000, 'há 2 h'],
    [-5 * 60_000, 'agora'],
  ])('%i ms depois de criado: "%s"', (ms, texto) => {
    expect(tempoRelativo(CRIADO, depois(ms))).toBe(texto);
  });
});
