import { describe, expect, it } from 'vitest';

import { dataDeHoje } from '@/utilitarios/data-de-hoje';

describe('dataDeHoje', () => {
  it('usa o dia de São Paulo quando o UTC já virou o dia', () => {
    expect(dataDeHoje(new Date('2026-11-25T01:30:00.000Z'))).toBe('2026-11-24');
  });

  it('usa o dia de São Paulo quando UTC e São Paulo estão no mesmo dia', () => {
    expect(dataDeHoje(new Date('2026-03-05T15:00:00.000Z'))).toBe('2026-03-05');
  });

  it('completa mês e dia com zero', () => {
    expect(dataDeHoje(new Date('2026-01-02T12:00:00.000Z'))).toBe('2026-01-02');
  });
});
