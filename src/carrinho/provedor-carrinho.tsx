'use client';

import { createContext, type ReactNode, useState, useSyncExternalStore } from 'react';

import type { ProdutoPublico } from '@/contratos';
import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';
import type { Escolhas } from '@/utilitarios/personalizacao-item';

import { criarArmazemCarrinho, type ArmazemCarrinho } from './armazem-carrinho';
import {
  adicionarLinha,
  alterarObservacao,
  alterarQuantidade,
  linhaDoItem,
  novoCarrinho,
  removerLinha,
  type Carrinho,
} from './carrinho';

const ContextoCarrinho = createContext<ArmazemCarrinho | null>(null);

/** No servidor não há aparelho: o carrinho aparece depois da hidratação. */
const CARRINHO_DO_SERVIDOR: Carrinho = novoCarrinho('');

/**
 * O carrinho da loja do slug (RF03), para o cardápio e o checkout. Fica no layout da loja:
 * passar de uma página a outra não perde o carrinho, nem quando ele vive só em memória.
 */
export function ProvedorCarrinho({ slug, children }: { readonly slug: string; readonly children: ReactNode }) {
  const [armazem] = useState(() => criarArmazemCarrinho(slug));
  return <ContextoCarrinho value={armazem}>{children}</ContextoCarrinho>;
}

/** As linhas do carrinho e as ações sobre elas. */
export function useCarrinho() {
  const armazem = useContextoObrigatorio(ContextoCarrinho, 'useCarrinho', 'ProvedorCarrinho');
  const { itens, chaveIdempotencia } = useSyncExternalStore(armazem.assinar, armazem.obter, () => CARRINHO_DO_SERVIDOR);
  return {
    itens,
    /** Vai no pedido (RNF10): a mesma em todas as tentativas deste carrinho. */
    chaveIdempotencia,
    adicionar: (produto: ProdutoPublico, escolhas: Escolhas) =>
      armazem.mudar((carrinho) => adicionarLinha(carrinho, linhaDoItem(produto, escolhas, crypto.randomUUID()))),
    alterarQuantidade: (idLinha: string, quantidade: number) =>
      armazem.mudar((carrinho) => alterarQuantidade(carrinho, idLinha, quantidade)),
    alterarObservacao: (idLinha: string, observacao: string) =>
      armazem.mudar((carrinho) => alterarObservacao(carrinho, idLinha, observacao)),
    remover: (idLinha: string) => armazem.mudar((carrinho) => removerLinha(carrinho, idLinha)),
    /** Depois do pedido criado: carrinho novo, chave nova (RNF10). */
    esvaziar: () => armazem.mudar(() => novoCarrinho(crypto.randomUUID())),
  };
}
