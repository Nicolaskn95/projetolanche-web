/*
 * Regras do carrinho (RF03), em funções puras: cada uma recebe o carrinho e devolve outro.
 * Os valores são estimativa para a tela; o oficial é o do servidor (seção 5.2).
 */
import {
  MAXIMO_ITENS_POR_PEDIDO,
  QUANTIDADE_MAXIMA_POR_ITEM,
  TAMANHO_MAXIMO_OBSERVACAO,
  type ProdutoPublico,
} from '@/contratos';
import { escolhidasNoGrupo, precoDoItem, type Escolhas } from '@/utilitarios/personalizacao-item';

import type { Carrinho, LinhaCarrinho } from './esquema-carrinho';

export type { Carrinho, LinhaCarrinho } from './esquema-carrinho';

/** Carrinho vazio, com a chave de idempotência que o acompanha até o pedido (RNF10). */
export function novoCarrinho(chaveIdempotencia: string): Carrinho {
  return { versao: 1, chaveIdempotencia, itens: [] };
}

/** O item personalizado (RF02) como linha do carrinho, com uma unidade e sem observação. */
export function linhaDoItem(produto: ProdutoPublico, escolhas: Escolhas, idLinha: string): LinhaCarrinho {
  return {
    idLinha,
    produtoId: produto.id,
    nomeProduto: produto.nome,
    precoUnitario: precoDoItem(produto, escolhas),
    quantidade: 1,
    observacao: '',
    escolhas,
    opcoesEscolhidas: produto.gruposOpcoes.flatMap((grupo) =>
      grupo.opcoes.filter((opcao) => escolhidasNoGrupo(escolhas, grupo).includes(opcao.id)).map((opcao) => opcao.nome),
    ),
  };
}

/** O carrinho já tem o máximo de linhas que um pedido aceita. */
export function carrinhoCheio(itens: readonly LinhaCarrinho[]): boolean {
  return itens.length >= MAXIMO_ITENS_POR_PEDIDO;
}

/** As escolhas numa forma única: grupos e opções em ordem, sem grupo vazio. */
function chaveDasEscolhas(escolhas: Escolhas): string {
  const grupos = Object.entries(escolhas)
    .filter(([, opcoes]) => opcoes.length > 0)
    .map(([grupo, opcoes]) => [grupo, [...opcoes].sort()] as const)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(grupos);
}

/**
 * A linha que o item novo pode somar: mesmo produto, mesmas escolhas e mesma observação (para
 * nenhuma observação ser aplicada a uma unidade que não a pediu) e ainda abaixo do máximo.
 */
function linhaParaSomar(itens: readonly LinhaCarrinho[], nova: LinhaCarrinho): LinhaCarrinho | undefined {
  return itens.find(
    (linha) =>
      linha.produtoId === nova.produtoId &&
      linha.observacao === nova.observacao &&
      linha.quantidade < QUANTIDADE_MAXIMA_POR_ITEM &&
      chaveDasEscolhas(linha.escolhas) === chaveDasEscolhas(nova.escolhas),
  );
}

/**
 * Soma a quantidade na linha igual que já está no carrinho; sem ela, põe a linha no fim.
 * Com o carrinho cheio e sem linha para somar, devolve o mesmo carrinho.
 */
export function adicionarLinha(carrinho: Carrinho, linha: LinhaCarrinho): Carrinho {
  const igual = linhaParaSomar(carrinho.itens, linha);
  if (igual !== undefined) {
    const quantidade = Math.min(igual.quantidade + linha.quantidade, QUANTIDADE_MAXIMA_POR_ITEM);
    return trocarLinha(carrinho, igual.idLinha, { quantidade });
  }
  return carrinhoCheio(carrinho.itens) ? carrinho : { ...carrinho, itens: [...carrinho.itens, linha] };
}

/** A quantidade da linha, mantida entre 1 e o máximo do contrato. */
export function alterarQuantidade(carrinho: Carrinho, idLinha: string, quantidade: number): Carrinho {
  return trocarLinha(carrinho, idLinha, { quantidade: Math.min(Math.max(quantidade, 1), QUANTIDADE_MAXIMA_POR_ITEM) });
}

/** A observação da linha (RF03), cortada no tamanho do contrato. */
export function alterarObservacao(carrinho: Carrinho, idLinha: string, observacao: string): Carrinho {
  return trocarLinha(carrinho, idLinha, { observacao: observacao.slice(0, TAMANHO_MAXIMO_OBSERVACAO) });
}

function trocarLinha(carrinho: Carrinho, idLinha: string, mudanca: Partial<LinhaCarrinho>): Carrinho {
  return {
    ...carrinho,
    itens: carrinho.itens.map((linha) => (linha.idLinha === idLinha ? { ...linha, ...mudanca } : linha)),
  };
}

export function removerLinha(carrinho: Carrinho, idLinha: string): Carrinho {
  return { ...carrinho, itens: carrinho.itens.filter((linha) => linha.idLinha !== idLinha) };
}

/** Preço do item: (preço base + adicionais) × quantidade (seção 5.2). */
export function totalDaLinha(linha: LinhaCarrinho): number {
  return linha.precoUnitario * linha.quantidade;
}

/** Soma dos itens (seção 5.2). */
export function subtotal(itens: readonly LinhaCarrinho[]): number {
  return itens.reduce((soma, linha) => soma + totalDaLinha(linha), 0);
}

/** Quantas unidades há no carrinho, somando as quantidades das linhas. */
export function quantidadeDeUnidades(itens: readonly LinhaCarrinho[]): number {
  return itens.reduce((soma, linha) => soma + linha.quantidade, 0);
}
