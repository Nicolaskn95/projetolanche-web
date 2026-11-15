import { describe, expect, it } from 'vitest';

import {
  comGrupoSalvo,
  descreverRegraDoGrupo,
  descreverUsoDoGrupo,
  perguntaDeExclusao,
  semGrupo,
} from '@/utilitarios/grupos-do-cardapio';

import { cardapioPreenchido, cardapioVazio, grupoAdicionais, grupoPontoCarne } from '../apoio/cardapio';

const nomes = (cardapio: typeof cardapioPreenchido) => cardapio.gruposOpcoes.map((g) => g.nome);

describe('comGrupoSalvo', () => {
  it('põe o grupo novo na ordem do nome, sem mexer no resto do cardápio', () => {
    const novo = { ...grupoPontoCarne, id: '65f1a2b3c4d5e6f708192d03', nome: 'Bebida do combo' };

    const resultado = comGrupoSalvo(cardapioPreenchido, novo);

    expect(nomes(resultado)).toEqual(['Adicionais', 'Bebida do combo', 'Ponto da carne']);
    expect(resultado.categorias).toBe(cardapioPreenchido.categorias);
    expect(resultado.produtos).toBe(cardapioPreenchido.produtos);
  });

  it('troca o grupo que já existe e o reposiciona se o nome mudou', () => {
    const renomeado = { ...grupoAdicionais, nome: 'Turbinar o lanche' };

    const resultado = comGrupoSalvo(cardapioPreenchido, renomeado);

    expect(resultado.gruposOpcoes).toEqual([grupoPontoCarne, renomeado]);
  });

  it('ordena como o português: sem diferença de maiúscula nem de acento', () => {
    const cardapio = { ...cardapioVazio, gruposOpcoes: [grupoAdicionais] };
    const acai = { ...grupoPontoCarne, nome: 'açaí' };

    expect(nomes(comGrupoSalvo(cardapio, acai))).toEqual(['açaí', 'Adicionais']);
  });
});

describe('semGrupo', () => {
  it('tira o grupo e o desvincula dos produtos que o usavam', () => {
    const resultado = semGrupo(cardapioPreenchido, grupoAdicionais.id);

    expect(resultado.gruposOpcoes).toEqual([grupoPontoCarne]);
    expect(resultado.produtos[0]).toEqual({ ...cardapioPreenchido.produtos[0], gruposOpcoesIds: [] });
    expect(resultado.categorias).toBe(cardapioPreenchido.categorias);
  });

  it('mantém nos produtos os outros grupos, na mesma ordem', () => {
    const produto = { ...cardapioPreenchido.produtos[0], gruposOpcoesIds: ['x', grupoAdicionais.id, 'y'] };
    const cardapio = { ...cardapioPreenchido, produtos: [produto] };

    expect(semGrupo(cardapio, grupoAdicionais.id).produtos[0].gruposOpcoesIds).toEqual(['x', 'y']);
  });
});

describe('descreverRegraDoGrupo', () => {
  it.each([
    [0, 1, 'Opcional, até 1 escolha'],
    [0, 3, 'Opcional, até 3 escolhas'],
    [1, 1, 'Obrigatório, escolher 1'],
    [2, 2, 'Obrigatório, escolher 2'],
    [1, 3, 'Obrigatório, de 1 a 3 escolhas'],
  ])('mínimo %i e máximo %i: "%s"', (minimo, maximo, texto) => {
    expect(descreverRegraDoGrupo({ minimo, maximo })).toBe(texto);
  });
});

describe('descreverUsoDoGrupo', () => {
  it.each([
    [0, 'Ainda não está em nenhum produto'],
    [1, 'Usado em 1 produto'],
    [4, 'Usado em 4 produtos'],
  ])('%i produtos: "%s"', (quantidadeProdutos, texto) => {
    expect(descreverUsoDoGrupo(quantidadeProdutos)).toBe(texto);
  });
});

describe('perguntaDeExclusao', () => {
  it.each([
    [0, 'Excluir este grupo?'],
    [1, 'Adicionais está em 1 produto e sai dele. Excluir mesmo assim?'],
    [3, 'Adicionais está em 3 produtos e sai deles. Excluir mesmo assim?'],
  ])('grupo em %i produtos: "%s"', (quantidadeProdutos, texto) => {
    expect(perguntaDeExclusao({ ...grupoAdicionais, quantidadeProdutos })).toBe(texto);
  });
});
