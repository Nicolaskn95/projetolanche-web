'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent } from 'react';

import { eventoPedidoRecebido, type PedidoPainel } from '@/contratos';
import { ouvinte } from '@/tempo-real/conexao-tempo-real';
import { useNotificacao } from '@/tempo-real/provedor-notificacao';
import { useAlertaSonoro } from '@/tempo-real/provedor-som';
import { useCanalPainelCompartilhado } from '@/tempo-real/provedor-tempo-real-painel';

/**
 * O alerta de pedido novo em qualquer tela do painel (RF09, R4-23, S4-24): a cada `pedido:recebido`
 * pela conexão única do `/painel` toca o som escolhido e mostra a notificação do sistema. Os pedidos
 * que já estavam em Novo ao conectar não passam por aqui. O clique na notificação abre o pedido.
 */
export function AlertaPedidoNovo() {
  const assinar = useCanalPainelCompartilhado()?.assinar;
  const roteador = useRouter();
  const { tocar } = useAlertaSonoro();
  const { notificar } = useNotificacao();

  const aoChegar = useEffectEvent((pedido: PedidoPainel) => {
    tocar();
    notificar(pedido, () => {
      window.focus();
      roteador.push(`/painel/pedidos?pedido=${pedido.id}`);
    });
  });

  useEffect(() => {
    if (assinar === undefined) {
      return;
    }
    return assinar(() => undefined, [ouvinte(eventoPedidoRecebido, ({ pedido }) => aoChegar(pedido))]);
  }, [assinar]);

  return null;
}
