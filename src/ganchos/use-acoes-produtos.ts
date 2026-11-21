'use client';

import { useState } from 'react';

import type { CardapioPainel, Produto } from '@/contratos';
import { definirProdutoEsgotado, excluirProduto, ordenarProdutos } from '@/servicos/cardapio.servico';
import { idsComItemMovido } from '@/utilitarios/lista';
import {
  comProdutoSalvo,
  comProdutosNaOrdem,
  produtosDaCategoria,
  semProduto,
} from '@/utilitarios/produtos-do-cardapio';

import { recarregarNoCodigo, useAcaoPorVez } from './use-acao-por-vez';
import type { AcoesRecurso } from './use-recurso-da-sessao';

/** O último produto movido, para o cartão dele pôr o foco de volta no botão usado. */
export interface ProdutoMovido {
  readonly produtoId: string;
  readonly deslocamento: -1 | 1;
}

/**
 * Ações dos produtos que não passam por formulário: esgotar ou repor, excluir e mover dentro
 * da categoria. Uma de cada vez, como nas categorias; `ORDEM_INVALIDA` recarrega o cardápio.
 */
export function useAcoesProdutos(cardapio: CardapioPainel, { atualizar, recarregar }: AcoesRecurso<CardapioPainel>) {
  const { executar, ...resto } = useAcaoPorVez(recarregarNoCodigo('ORDEM_INVALIDA', recarregar));
  const [movido, setMovido] = useState<ProdutoMovido | null>(null);

  function guardar(salvo: Produto) {
    atualizar((atual) => comProdutoSalvo(atual, salvo));
  }

  function alternarEsgotado({ id, nome, esgotado }: Produto) {
    return executar(
      (token) => definirProdutoEsgotado(token, id, { esgotado: !esgotado }),
      (salvo) => {
        guardar(salvo);
        return salvo.esgotado
          ? `${nome} está esgotado: o cliente o vê indisponível.`
          : `${nome} voltou a ficar disponível.`;
      },
    );
  }

  function excluir({ id, nome }: Produto) {
    return executar(
      (token) => excluirProduto(token, id),
      () => {
        atualizar((atual) => semProduto(atual, id));
        return `${nome} foi excluído.`;
      },
    );
  }

  function mover({ id, nome, categoriaId }: Produto, nomeCategoria: string, deslocamento: -1 | 1) {
    const ids = idsComItemMovido(produtosDaCategoria(cardapio.produtos, categoriaId), id, deslocamento);
    return executar(
      (token) => ordenarProdutos(token, categoriaId, { ids }),
      () => {
        atualizar((atual) => comProdutosNaOrdem(atual, ids));
        setMovido({ produtoId: id, deslocamento });
        return `${nome} agora é o ${ids.indexOf(id) + 1}º de ${ids.length} em ${nomeCategoria}.`;
      },
    );
  }

  return { ...resto, movido, guardar, alternarEsgotado, excluir, mover };
}
