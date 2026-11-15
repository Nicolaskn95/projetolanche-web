import { describe, expect, it } from 'vitest';

import { comItemMovido } from '@/utilitarios/lista';

describe('comItemMovido', () => {
  const lista = ['a', 'b', 'c'] as const;

  it('troca o item com o vizinho de cima ou de baixo, sem mudar a lista original', () => {
    expect(comItemMovido(lista, 1, -1)).toEqual(['b', 'a', 'c']);
    expect(comItemMovido(lista, 1, 1)).toEqual(['a', 'c', 'b']);
    expect(lista).toEqual(['a', 'b', 'c']);
  });

  it('na ponta, devolve a mesma ordem', () => {
    expect(comItemMovido(lista, 0, -1)).toEqual(['a', 'b', 'c']);
    expect(comItemMovido(lista, 2, 1)).toEqual(['a', 'b', 'c']);
  });
});
