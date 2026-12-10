'use client';

import { useState } from 'react';

import {
  type AvancarStatusPedidoEntrada,
  type ListaPedidosPainel,
  type MotivoPedidoEntrada,
  type PedidoPainel,
  ROTULOS_STATUS_PEDIDO,
} from '@/contratos';
import { avancarStatusPedido, cancelarPedidoLoja, recusarPedido } from '@/servicos/pedidos-painel.servico';
import { anuncioDoEncerramento, comPedidoAtual } from '@/utilitarios/pedidos-kanban';

import { recarregarNoCodigo, useAcaoPorVez } from './use-acao-por-vez';
import type { AcoesRecurso } from './use-recurso-da-sessao';

/** Recusar (só no `novo`) e cancelar (em andamento): os dois levam o motivo ao cliente (RF26). */
export type Encerramento = 'recusa' | 'cancelamento';

const ROTA_DO_ENCERRAMENTO = { recusa: recusarPedido, cancelamento: cancelarPedidoLoja } as const;
const PALAVRA_DO_ENCERRAMENTO = { recusa: 'recusado', cancelamento: 'cancelado' } as const;

/**
 * Onde o foco vai depois de uma ação, porque o botão usado sai da tela: o cartão que mudou de
 * coluna, ou o título da coluna de onde o cartão saiu do Kanban.
 */
export type Foco = { readonly pedidoId: string } | { readonly colunaId: string };

/**
 * Ações do Kanban (RF09, RF26), uma de cada vez (`ocupado`). A lista passa a ter o pedido que a
 * API devolveu; recusado ou cancelado, ele sai das colunas sozinho e vai a `aoEncerrar` (a lista de estornos, RF26). `TRANSICAO_STATUS_INVALIDA`
 * quer dizer que o pedido mudou em outro lugar: a lista é relida e a mensagem aparece.
 */
export function useAcoesPedidos(
  { atualizar, recarregar }: AcoesRecurso<ListaPedidosPainel>,
  aoEncerrar: (pedido: PedidoPainel) => void,
) {
  const { executar, ...resto } = useAcaoPorVez(recarregarNoCodigo('TRANSICAO_STATUS_INVALIDA', recarregar));
  const [foco, setFoco] = useState<Foco | null>(null);

  function avancar(
    pedido: PedidoPainel,
    entrada: AvancarStatusPedidoEntrada,
    aoFalharLocal?: (erro: unknown) => boolean,
  ) {
    return executar(
      (token) => avancarStatusPedido(token, pedido.id, entrada),
      (salvo) => {
        atualizar((lista) => comPedidoAtual(lista, salvo));
        setFoco({ pedidoId: salvo.id });
        return `Pedido #${salvo.numero} foi para ${ROTULOS_STATUS_PEDIDO[salvo.status]}.`;
      },
      aoFalharLocal,
    );
  }

  function encerrar(pedido: PedidoPainel, colunaId: string, tipo: Encerramento, entrada: MotivoPedidoEntrada) {
    return executar(
      (token) => ROTA_DO_ENCERRAMENTO[tipo](token, pedido.id, entrada),
      (salvo) => {
        atualizar((lista) => comPedidoAtual(lista, salvo));
        aoEncerrar(salvo);
        setFoco({ colunaId });
        return anuncioDoEncerramento(salvo, PALAVRA_DO_ENCERRAMENTO[tipo]);
      },
    );
  }

  return { ...resto, foco, focarEm: setFoco, avancar, encerrar };
}
