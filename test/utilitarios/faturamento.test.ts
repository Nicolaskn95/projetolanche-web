import { describe, expect, it } from 'vitest';

import { rotuloDoDia } from '@/utilitarios/faturamento';

describe('rotuloDoDia', () => {
  it('formata AAAA-MM-DD como DD/MM sem passar por Date', () => {
    expect(rotuloDoDia('2026-11-05')).toBe('05/11');
    expect(rotuloDoDia('2026-01-31')).toBe('31/01');
  });
});
