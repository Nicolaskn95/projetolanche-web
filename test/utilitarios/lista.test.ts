import { describe, expect, it } from 'vitest';

import { comItemMovido, comItemSalvo, idsComItemMovido } from '@/utilitarios/lista';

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

describe('idsComItemMovido', () => {
  const itens = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('devolve todos os identificadores, com o item uma posição acima ou abaixo', () => {
    expect(idsComItemMovido(itens, 'c', -1)).toEqual(['a', 'c', 'b']);
    expect(idsComItemMovido(itens, 'a', 1)).toEqual(['b', 'a', 'c']);
  });

  it.each([
    ['o primeiro não sobe', 'a', -1],
    ['o último não desce', 'c', 1],
  ] as const)('%s: a ordem fica como está', (_caso, id, deslocamento) => {
    expect(idsComItemMovido(itens, id, deslocamento)).toEqual(['a', 'b', 'c']);
  });
});

describe('comItemSalvo', () => {
  const itens = [
    { id: 'a', nome: 'A' },
    { id: 'b', nome: 'B' },
  ];

  it('troca no lugar o item que já existe e põe o novo no fim', () => {
    expect(comItemSalvo(itens, { id: 'a', nome: 'A2' })).toEqual([
      { id: 'a', nome: 'A2' },
      { id: 'b', nome: 'B' },
    ]);
    expect(comItemSalvo(itens, { id: 'c', nome: 'C' }).map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });
});
