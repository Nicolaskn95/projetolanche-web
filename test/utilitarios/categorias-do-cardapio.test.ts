import { describe, expect, it } from 'vitest';

import {
  comCategoriaSalva,
  comCategoriasNaOrdem,
  idsComCategoriaMovida,
  semCategoria,
} from '@/utilitarios/categorias-do-cardapio';

import {
  cardapioPreenchido,
  cardapioVazio,
  categoriaBebidas,
  categoriaLanches,
  categoriaPorcoes,
} from '../apoio/cardapio';

const nomes = (cardapio: typeof cardapioPreenchido) => cardapio.categorias.map((c) => c.nome);

describe('comCategoriaSalva', () => {
  it('põe a categoria nova no fim, sem mexer no resto do cardápio', () => {
    const nova = { id: '65f1a2b3c4d5e6f708192b04', nome: 'Doces', ordem: 3, ativa: true };

    const resultado = comCategoriaSalva(cardapioPreenchido, nova);

    expect(nomes(resultado)).toEqual(['Lanches', 'Porções', 'Bebidas', 'Doces']);
    expect(resultado.produtos).toBe(cardapioPreenchido.produtos);
    expect(resultado.gruposOpcoes).toBe(cardapioPreenchido.gruposOpcoes);
  });

  it('troca no lugar a categoria que já existe', () => {
    const renomeada = { ...categoriaPorcoes, nome: 'Petiscos', ativa: true };

    const resultado = comCategoriaSalva(cardapioPreenchido, renomeada);

    expect(resultado.categorias).toEqual([categoriaLanches, renomeada, categoriaBebidas]);
  });

  it('cria a primeira categoria num cardápio vazio', () => {
    expect(comCategoriaSalva(cardapioVazio, categoriaLanches).categorias).toEqual([categoriaLanches]);
  });
});

describe('semCategoria', () => {
  it('tira só a categoria indicada e mantém o resto do cardápio', () => {
    const resultado = semCategoria(cardapioPreenchido, categoriaPorcoes.id);

    expect(resultado.categorias).toEqual([categoriaLanches, categoriaBebidas]);
    expect(resultado.produtos).toBe(cardapioPreenchido.produtos);
  });
});

describe('idsComCategoriaMovida', () => {
  const { categorias } = cardapioPreenchido;

  it('sobe a categoria uma posição e devolve todos os identificadores', () => {
    expect(idsComCategoriaMovida(categorias, categoriaBebidas.id, -1)).toEqual([
      categoriaLanches.id,
      categoriaBebidas.id,
      categoriaPorcoes.id,
    ]);
  });

  it('desce a categoria uma posição', () => {
    expect(idsComCategoriaMovida(categorias, categoriaLanches.id, 1)).toEqual([
      categoriaPorcoes.id,
      categoriaLanches.id,
      categoriaBebidas.id,
    ]);
  });

  it.each([
    ['a primeira não sobe', categoriaLanches.id, -1],
    ['a última não desce', categoriaBebidas.id, 1],
  ] as const)('%s: a ordem fica como está', (_caso, id, deslocamento) => {
    expect(idsComCategoriaMovida(categorias, id, deslocamento)).toEqual(categorias.map((c) => c.id));
  });
});

describe('comCategoriasNaOrdem', () => {
  it('reordena as categorias pelos identificadores e renumera a ordem a partir de 0', () => {
    const ids = [categoriaBebidas.id, categoriaLanches.id, categoriaPorcoes.id];

    const resultado = comCategoriasNaOrdem(cardapioPreenchido, ids);

    expect(resultado.categorias).toEqual([
      { ...categoriaBebidas, ordem: 0 },
      { ...categoriaLanches, ordem: 1 },
      { ...categoriaPorcoes, ordem: 2 },
    ]);
    expect(resultado.produtos).toBe(cardapioPreenchido.produtos);
  });
});
