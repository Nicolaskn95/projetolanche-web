import { describe, expect, it } from 'vitest';

import type { CardapioPainel, Produto } from '@/contratos';
import {
  comProdutoSalvo,
  comProdutosNaOrdem,
  nomesDosGruposDoProduto,
  produtosDaCategoria,
  semProduto,
} from '@/utilitarios/produtos-do-cardapio';

import {
  cardapioPreenchido,
  categoriaBebidas,
  categoriaLanches,
  grupoAdicionais,
  grupoPontoCarne,
  produtoXSalada,
} from '../apoio/cardapio';

const xBacon: Produto = {
  ...produtoXSalada,
  id: '65f1a2b3c4d5e6f708192c02',
  nome: 'X-Bacon',
  ordem: 1,
  gruposOpcoesIds: [],
};
const refrigerante: Produto = {
  ...produtoXSalada,
  id: '65f1a2b3c4d5e6f708192c03',
  categoriaId: categoriaBebidas.id,
  nome: 'Refrigerante',
  ordem: 0,
  gruposOpcoesIds: [],
};
// Fora da ordem de propósito: a lista de cada categoria segue `ordem`.
const cardapio: CardapioPainel = { ...cardapioPreenchido, produtos: [xBacon, refrigerante, produtoXSalada] };

const nomes = (produtos: readonly Produto[]) => produtos.map((produto) => produto.nome);
const usoDosGrupos = (resultado: CardapioPainel) =>
  resultado.gruposOpcoes.map((grupo) => [grupo.nome, grupo.quantidadeProdutos]);

describe('produtosDaCategoria', () => {
  it('só os produtos da categoria, na ordem dela', () => {
    expect(nomes(produtosDaCategoria(cardapio.produtos, categoriaLanches.id))).toEqual(['X-Salada', 'X-Bacon']);
    expect(nomes(produtosDaCategoria(cardapio.produtos, categoriaBebidas.id))).toEqual(['Refrigerante']);
  });
});

describe('comProdutoSalvo', () => {
  it('troca no lugar o produto que já existe', () => {
    const salvo = { ...produtoXSalada, nome: 'X-Salada especial', esgotado: true };

    const resultado = comProdutoSalvo(cardapio, salvo);

    expect(nomes(resultado.produtos)).toEqual(['X-Bacon', 'Refrigerante', 'X-Salada especial']);
    expect(resultado.produtos[2].esgotado).toBe(true);
    expect(resultado.categorias).toBe(cardapio.categorias);
  });

  it('acrescenta o produto novo', () => {
    const novo = { ...xBacon, id: '65f1a2b3c4d5e6f708192c09', nome: 'X-Tudo', ordem: 2 };

    expect(nomes(comProdutoSalvo(cardapio, novo).produtos)).toEqual(['X-Bacon', 'Refrigerante', 'X-Salada', 'X-Tudo']);
  });

  it('recalcula em quantos produtos cada grupo está', () => {
    const salvo = { ...xBacon, gruposOpcoesIds: [grupoPontoCarne.id, grupoAdicionais.id] };

    expect(usoDosGrupos(comProdutoSalvo(cardapio, salvo))).toEqual([
      ['Adicionais', 2],
      ['Ponto da carne', 1],
    ]);
  });
});

describe('semProduto', () => {
  it('tira o produto e o desconta dos grupos que ele usava', () => {
    const resultado = semProduto(cardapio, produtoXSalada.id);

    expect(nomes(resultado.produtos)).toEqual(['X-Bacon', 'Refrigerante']);
    expect(usoDosGrupos(resultado)).toEqual([
      ['Adicionais', 0],
      ['Ponto da carne', 0],
    ]);
  });
});

describe('comProdutosNaOrdem', () => {
  it('renumera os produtos da lista pela posição nela, sem mexer nos outros', () => {
    const resultado = comProdutosNaOrdem(cardapio, [xBacon.id, produtoXSalada.id]);

    expect(nomes(produtosDaCategoria(resultado.produtos, categoriaLanches.id))).toEqual(['X-Bacon', 'X-Salada']);
    expect(resultado.produtos.map((produto) => [produto.nome, produto.ordem])).toEqual([
      ['X-Bacon', 0],
      ['Refrigerante', 0],
      ['X-Salada', 1],
    ]);
  });
});

describe('nomesDosGruposDoProduto', () => {
  it('os nomes na ordem do produto, sem os grupos que já não existem', () => {
    const produto = {
      ...produtoXSalada,
      gruposOpcoesIds: [grupoPontoCarne.id, '65f1a2b3c4d5e6f708192dff', grupoAdicionais.id],
    };

    expect(nomesDosGruposDoProduto(produto, cardapio.gruposOpcoes)).toEqual(['Ponto da carne', 'Adicionais']);
  });
});
