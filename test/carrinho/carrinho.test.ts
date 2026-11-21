import { describe, expect, it } from 'vitest';

import {
  adicionarLinha,
  alterarObservacao,
  alterarQuantidade,
  carrinhoCheio,
  linhaDoItem,
  novoCarrinho,
  quantidadeDeUnidades,
  removerLinha,
  subtotal,
  totalDaLinha,
  type Carrinho,
} from '@/carrinho/carrinho';
import { MAXIMO_ITENS_POR_PEDIDO, QUANTIDADE_MAXIMA_POR_ITEM, TAMANHO_MAXIMO_OBSERVACAO } from '@/contratos';

import { grupoAdicionais, grupoPao, produtoMonteSeuLanche, produtoRefrigerante } from '../apoio/cardapio-publico';

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';

/** Brioche, Bacon e Ovo: 22,00 + 4,00 + 2,50. */
const escolhasDoLanche = {
  [grupoAdicionais.id]: [grupoAdicionais.opcoes[1].id, grupoAdicionais.opcoes[0].id],
  [grupoPao.id]: [grupoPao.opcoes[0].id],
};

function comLinhas(): Carrinho {
  return [linhaDoItem(produtoMonteSeuLanche, escolhasDoLanche, 'lanche'), linhaDoItem(produtoRefrigerante, {}, 'refri')].reduce(
    adicionarLinha,
    novoCarrinho(CHAVE),
  );
}

function linha(carrinho: Carrinho, idLinha: string) {
  return carrinho.itens.find((item) => item.idLinha === idLinha);
}

describe('carrinho (RF03)', () => {
  it('nasce vazio, na versão 1, com a chave de idempotência recebida (RNF10)', () => {
    expect(novoCarrinho(CHAVE)).toEqual({ versao: 1, chaveIdempotencia: CHAVE, itens: [] });
  });

  it('a linha guarda o preço com os adicionais e o nome das opções na ordem do produto (RF02, seção 5.2)', () => {
    expect(linhaDoItem(produtoMonteSeuLanche, escolhasDoLanche, 'lanche')).toEqual({
      idLinha: 'lanche',
      produtoId: produtoMonteSeuLanche.id,
      nomeProduto: 'Monte seu lanche',
      precoUnitario: 2850,
      quantidade: 1,
      observacao: '',
      escolhas: escolhasDoLanche,
      opcoesEscolhidas: ['Brioche', 'Bacon', 'Ovo'],
    });
  });

  it('adiciona cada item numa linha nova, no fim', () => {
    expect(comLinhas().itens.map((item) => item.idLinha)).toEqual(['lanche', 'refri']);
  });

  it('não passa do máximo de itens do pedido', () => {
    const cheio = Array.from({ length: MAXIMO_ITENS_POR_PEDIDO }, (_, i) => linhaDoItem(produtoRefrigerante, {}, `l${i}`)).reduce(
      adicionarLinha,
      novoCarrinho(CHAVE),
    );
    const quaseCheio = removerLinha(cheio, 'l0');

    expect(carrinhoCheio(cheio.itens)).toBe(true);
    expect(carrinhoCheio(quaseCheio.itens)).toBe(false);
    expect(adicionarLinha(cheio, linhaDoItem(produtoRefrigerante, {}, 'mais'))).toBe(cheio);
    expect(adicionarLinha(quaseCheio, linhaDoItem(produtoRefrigerante, {}, 'mais')).itens).toHaveLength(MAXIMO_ITENS_POR_PEDIDO);
  });

  it('alterar a quantidade muda o total da linha e o subtotal, só da linha pedida', () => {
    const carrinho = alterarQuantidade(comLinhas(), 'lanche', 3);

    expect(linha(carrinho, 'lanche')?.quantidade).toBe(3);
    expect(totalDaLinha(linha(carrinho, 'lanche')!)).toBe(8550);
    expect(linha(carrinho, 'refri')?.quantidade).toBe(1);
    expect(subtotal(comLinhas().itens)).toBe(3450);
    expect(subtotal(carrinho.itens)).toBe(9150);
    expect(quantidadeDeUnidades(carrinho.itens)).toBe(4);
  });

  it('a quantidade fica entre 1 e o máximo do contrato', () => {
    expect(linha(alterarQuantidade(comLinhas(), 'lanche', 0), 'lanche')?.quantidade).toBe(1);
    expect(linha(alterarQuantidade(comLinhas(), 'lanche', QUANTIDADE_MAXIMA_POR_ITEM), 'lanche')?.quantidade).toBe(99);
    expect(linha(alterarQuantidade(comLinhas(), 'lanche', QUANTIDADE_MAXIMA_POR_ITEM + 1), 'lanche')?.quantidade).toBe(99);
  });

  it('guarda a observação da linha, cortada no tamanho do contrato', () => {
    const carrinho = alterarObservacao(comLinhas(), 'refri', 'bem gelado');
    const longa = alterarObservacao(comLinhas(), 'refri', 'x'.repeat(TAMANHO_MAXIMO_OBSERVACAO + 5));

    expect(linha(carrinho, 'refri')?.observacao).toBe('bem gelado');
    expect(linha(carrinho, 'lanche')?.observacao).toBe('');
    expect(linha(longa, 'refri')?.observacao).toHaveLength(TAMANHO_MAXIMO_OBSERVACAO);
  });

  it('remove só a linha pedida e mantém a chave', () => {
    const carrinho = removerLinha(comLinhas(), 'lanche');

    expect(carrinho.itens.map((item) => item.idLinha)).toEqual(['refri']);
    expect(carrinho.chaveIdempotencia).toBe(CHAVE);
    expect(subtotal(carrinho.itens)).toBe(600);
  });
});
