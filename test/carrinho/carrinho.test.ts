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

  describe('o mesmo item de novo', () => {
    const inverso = {
      [grupoPao.id]: [grupoPao.opcoes[0].id],
      [grupoAdicionais.id]: [grupoAdicionais.opcoes[0].id, grupoAdicionais.opcoes[1].id],
    };

    it('soma a quantidade na linha de mesmo produto e mesmas escolhas, em qualquer ordem', () => {
      const carrinho = adicionarLinha(comLinhas(), linhaDoItem(produtoMonteSeuLanche, inverso, 'outra'));

      expect(carrinho.itens.map((item) => item.idLinha)).toEqual(['lanche', 'refri']);
      expect(linha(carrinho, 'lanche')?.quantidade).toBe(2);
    });

    it('com escolhas diferentes, é linha nova', () => {
      const carrinho = adicionarLinha(comLinhas(), linhaDoItem(produtoMonteSeuLanche, {}, 'puro'));

      expect(carrinho.itens.map((item) => item.idLinha)).toEqual(['lanche', 'refri', 'puro']);
    });

    it('grupo sem opção marcada vale como grupo ausente', () => {
      const carrinho = adicionarLinha(
        adicionarLinha(comLinhas(), linhaDoItem(produtoRefrigerante, { [grupoPao.id]: [] }, 'refri2')),
        linhaDoItem(produtoRefrigerante, {}, 'refri3'),
      );

      expect(linha(carrinho, 'refri')?.quantidade).toBe(3);
      expect(carrinho.itens).toHaveLength(2);
    });

    it('linha com observação não recebe a unidade nova (a observação não vira de quem não a pediu)', () => {
      const comObservacao = alterarObservacao(comLinhas(), 'refri', 'sem gelo');
      const carrinho = adicionarLinha(comObservacao, linhaDoItem(produtoRefrigerante, {}, 'refri2'));

      expect(carrinho.itens.map((item) => item.idLinha)).toEqual(['lanche', 'refri', 'refri2']);
      expect(linha(carrinho, 'refri')).toMatchObject({ quantidade: 1, observacao: 'sem gelo' });
    });

    it('soma na linha sem observação, mesmo havendo outra igual com observação antes', () => {
      const base = adicionarLinha(
        alterarObservacao(adicionarLinha(novoCarrinho(CHAVE), linhaDoItem(produtoRefrigerante, {}, 'a')), 'a', 'sem gelo'),
        linhaDoItem(produtoRefrigerante, {}, 'b'),
      );
      const carrinho = adicionarLinha(base, linhaDoItem(produtoRefrigerante, {}, 'c'));

      expect(carrinho.itens.map((item) => [item.idLinha, item.quantidade])).toEqual([['a', 1], ['b', 2]]);
    });

    it('linha no máximo por item não passa dele: a unidade vai para linha nova', () => {
      const noMaximo = alterarQuantidade(comLinhas(), 'refri', QUANTIDADE_MAXIMA_POR_ITEM);
      const carrinho = adicionarLinha(noMaximo, linhaDoItem(produtoRefrigerante, {}, 'refri2'));

      expect(linha(carrinho, 'refri')?.quantidade).toBe(QUANTIDADE_MAXIMA_POR_ITEM);
      expect(linha(carrinho, 'refri2')?.quantidade).toBe(1);
    });

    it('com o carrinho cheio, ainda soma na linha igual, e só ela', () => {
      const variados = Array.from({ length: MAXIMO_ITENS_POR_PEDIDO }, (_, i) =>
        linhaDoItem(produtoRefrigerante, { g: [`o${i}`] }, `v${i}`),
      ).reduce(adicionarLinha, novoCarrinho(CHAVE));
      expect(carrinhoCheio(variados.itens)).toBe(true);

      const somado = adicionarLinha(variados, linhaDoItem(produtoRefrigerante, { g: ['o3'] }, 'x'));
      expect(somado.itens).toHaveLength(MAXIMO_ITENS_POR_PEDIDO);
      expect(linha(somado, 'v3')?.quantidade).toBe(2);
    });
  });

  it('não passa do máximo de itens do pedido', () => {
    const cheio = Array.from({ length: MAXIMO_ITENS_POR_PEDIDO }, (_, i) => linhaDoItem(produtoRefrigerante, { g: [`o${i}`] }, `l${i}`)).reduce(
      adicionarLinha,
      novoCarrinho(CHAVE),
    );
    const quaseCheio = removerLinha(cheio, 'l0');

    expect(carrinhoCheio(cheio.itens)).toBe(true);
    expect(carrinhoCheio(quaseCheio.itens)).toBe(false);
    expect(adicionarLinha(cheio, linhaDoItem(produtoRefrigerante, { g: ['novo'] }, 'mais'))).toBe(cheio);
    expect(adicionarLinha(quaseCheio, linhaDoItem(produtoRefrigerante, { g: ['novo'] }, 'mais')).itens).toHaveLength(MAXIMO_ITENS_POR_PEDIDO);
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
