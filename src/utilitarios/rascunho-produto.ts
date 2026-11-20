import { z } from 'zod';

import {
  centavosSchema,
  type GrupoOpcoes,
  MAXIMO_GRUPOS_POR_PRODUTO,
  type Produto,
  salvarProdutoEntradaSchema,
} from '@/contratos';

import { centavosEmTextoReais, reaisParaCentavos } from './dinheiro';
import { comItemMovido } from './lista';
import { gruposNaOrdem } from './produtos-do-cardapio';

/*
 * O produto enquanto o lojista o edita: os campos como texto, do jeito que estão na tela, e
 * os grupos de opções na ordem escolhida. Só `entradaDoProduto` o converte para a entrada
 * da rota, que o esquema do contrato valida.
 */

export interface ProdutoRascunho {
  readonly categoriaId: string;
  readonly nome: string;
  readonly descricao: string;
  /** Preço em reais, como digitado (já limpo): "25,90". */
  readonly preco: string;
  /** Na ordem em que o cliente vê os grupos no produto. */
  readonly gruposOpcoesIds: readonly string[];
}

/** Os caminhos que podem ter erro, na ordem da tela (o foco vai para o primeiro). */
export const CAMPOS_DO_PRODUTO = ['categoriaId', 'nome', 'descricao', 'preco', 'gruposOpcoesIds'] as const;

/** O rascunho de um produto salvo, para editar; sem produto, o de um novo na categoria. */
export function rascunhoDoProduto(categoriaId: string, produto?: Produto): ProdutoRascunho {
  if (!produto) {
    return { categoriaId, nome: '', descricao: '', preco: '', gruposOpcoesIds: [] };
  }
  const { nome, descricao, preco, gruposOpcoesIds } = produto;
  return { categoriaId: produto.categoriaId, nome, descricao, preco: centavosEmTextoReais(preco), gruposOpcoesIds };
}

/** O grupo no fim da lista do produto; já presente, ou com a lista cheia, nada muda. */
export function comGrupoNoProduto(rascunho: ProdutoRascunho, grupoId: string): ProdutoRascunho {
  const { gruposOpcoesIds } = rascunho;
  if (gruposOpcoesIds.includes(grupoId) || gruposOpcoesIds.length >= MAXIMO_GRUPOS_POR_PRODUTO) {
    return rascunho;
  }
  return { ...rascunho, gruposOpcoesIds: [...gruposOpcoesIds, grupoId] };
}

export function semGrupoNoProduto(rascunho: ProdutoRascunho, grupoId: string): ProdutoRascunho {
  return { ...rascunho, gruposOpcoesIds: rascunho.gruposOpcoesIds.filter((id) => id !== grupoId) };
}

/** O grupo uma posição acima (-1) ou abaixo (1); a ordem da tela é a ordem enviada. */
export function comGrupoMovidoNoProduto(
  rascunho: ProdutoRascunho,
  grupoId: string,
  deslocamento: -1 | 1,
): ProdutoRascunho {
  const { gruposOpcoesIds } = rascunho;
  return { ...rascunho, gruposOpcoesIds: comItemMovido(gruposOpcoesIds, gruposOpcoesIds.indexOf(grupoId), deslocamento) };
}

/** Os grupos da loja que o produto ainda não tem, para escolher o próximo. */
export function gruposForaDoProduto(rascunho: ProdutoRascunho, gruposOpcoes: readonly GrupoOpcoes[]): GrupoOpcoes[] {
  return gruposOpcoes.filter((grupo) => !rascunho.gruposOpcoesIds.includes(grupo.id));
}

/**
 * Os grupos escolhidos, na ordem do produto. Um grupo excluído na outra seção enquanto o
 * formulário estava aberto some daqui e não é enviado.
 */
export function gruposDoRascunho(rascunho: ProdutoRascunho, gruposOpcoes: readonly GrupoOpcoes[]): GrupoOpcoes[] {
  return gruposNaOrdem(rascunho.gruposOpcoesIds, gruposOpcoes);
}

/**
 * A entrada da rota de criar ou de editar o produto, com o preço em centavos inteiros. O campo
 * de preço sem nenhum algarismo vai sem preço, para `esquemaDoProduto` recusar: vazio não vira
 * R$ 0,00 (decisão 2 da etapa 1).
 */
export function entradaDoProduto(rascunho: ProdutoRascunho, gruposOpcoes: readonly GrupoOpcoes[]) {
  return {
    ...rascunho,
    preco: /\d/u.test(rascunho.preco) ? reaisParaCentavos(rascunho.preco) : undefined,
    gruposOpcoesIds: gruposDoRascunho(rascunho, gruposOpcoes).map((grupo) => grupo.id),
  };
}

/**
 * O esquema do contrato para salvar o produto, só com a mensagem de preço faltando dita ao
 * lojista. O valor digitado continua passando pelas regras de `centavosSchema`; 0 é aceito.
 */
export const esquemaDoProduto = salvarProdutoEntradaSchema.extend({
  preco: z.number({ error: 'Informe o preço do produto. Para um item sem custo, digite 0.' }).pipe(centavosSchema),
});
