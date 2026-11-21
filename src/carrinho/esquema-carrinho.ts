/*
 * Formato do carrinho guardado no aparelho (ARQUITETURA-FRONTEND.md, seção 3.8). Não é
 * contrato da API: é do front-end, e o que vem do armazenamento passa por aqui antes de
 * ser usado. Conteúdo inválido ou de outra versão é descartado.
 */
import { z } from 'zod';

import {
  MAXIMO_ITENS_POR_PEDIDO,
  QUANTIDADE_MAXIMA_POR_ITEM,
  TAMANHO_MAXIMO_OBSERVACAO,
  centavosSchema,
  idSchema,
} from '@/contratos';

const linhaCarrinhoSchema = z.object({
  /** Identifica a linha no aparelho; o mesmo produto pode estar em várias linhas. */
  idLinha: z.string().min(1),
  produtoId: idSchema,
  nomeProduto: z.string(),
  /** Preço base mais os adicionais quando o item entrou; vai em `precoUnitarioEsperado`. */
  precoUnitario: centavosSchema,
  quantidade: z.number().int().min(1).max(QUANTIDADE_MAXIMA_POR_ITEM),
  /** Texto livre do cliente (RF03); vazio quando não há. */
  observacao: z.string().max(TAMANHO_MAXIMO_OBSERVACAO),
  /** As opções marcadas pelo `id` do grupo, como `Escolhas` da personalização. */
  escolhas: z.record(z.string(), z.array(z.string()).readonly()),
  /** Os nomes das opções marcadas, só para exibir. */
  opcoesEscolhidas: z.array(z.string()).readonly(),
});
export type LinhaCarrinho = Readonly<z.infer<typeof linhaCarrinhoSchema>>;

const carrinhoSchema = z.object({
  versao: z.literal(1),
  /** RNF10: nasce com o carrinho e fica com ele até o pedido ser criado. */
  chaveIdempotencia: z.uuid(),
  itens: z.array(linhaCarrinhoSchema).max(MAXIMO_ITENS_POR_PEDIDO),
});
export interface Carrinho {
  readonly versao: 1;
  readonly chaveIdempotencia: string;
  readonly itens: readonly LinhaCarrinho[];
}

/** O carrinho guardado, ou `null` quando o conteúdo não serve. */
export function interpretarCarrinho(guardado: string): Carrinho | null {
  const resultado = carrinhoSchema.safeParse(lerJson(guardado));
  return resultado.success ? resultado.data : null;
}

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}
