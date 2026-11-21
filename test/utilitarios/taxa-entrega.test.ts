import { describe, expect, it } from 'vitest';

import { formatarCentavos } from '@/utilitarios/dinheiro';
import { textoDaTaxa } from '@/utilitarios/taxa-entrega';

describe('textoDaTaxa', () => {
  it('mostra o valor em reais', () => {
    expect(textoDaTaxa(500)).toBe(formatarCentavos(500));
    expect(textoDaTaxa(500)).toMatch(/^R\$\s5,00$/u);
  });

  it('taxa zero é entrega grátis, com o texto pedido', () => {
    expect(textoDaTaxa(0)).toBe('Grátis');
    expect(textoDaTaxa(0, 'entrega grátis')).toBe('entrega grátis');
  });
});
