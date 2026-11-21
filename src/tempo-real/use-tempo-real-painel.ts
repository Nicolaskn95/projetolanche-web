'use client';

import { useEffect, useEffectEvent } from 'react';

import { useSessaoLojista } from '@/componentes/painel/casca-painel';
import {
  canalPainel,
  eventoPedidoAtualizadoPainel,
  eventoPedidoRecebido,
  type ListaPedidosPainel,
  type PedidoPainel,
} from '@/contratos';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { useSessao } from '@/sessao/provedor-sessao';
import { comPedidoAtual } from '@/utilitarios/pedidos-kanban';

import { abrirCanal, acompanharCanal, ouvinte } from './conexao-tempo-real';

/**
 * O canal `/painel` do Kanban (RF09, seção 11.12): a cada connect relê a lista; `pedido:recebido`
 * põe o pedido na lista e chama `aoChegarPedido` (o alerta, uma vez por pedido, E2-6);
 * `pedido:atualizado` troca o pedido (recusado ou cancelado sai das colunas sozinho).
 *
 * A conexão leva o token de acesso de agora e é refeita quando a sessão troca de token. Desconectada
 * pelo servidor (o token venceu, RNF08), pede a renovação; o token novo reabre a conexão. Se a
 * renovação falhar sem rede, a sessão tenta de novo sozinha e a conexão volta com o token dela.
 */
export function useTempoRealPainel(
  { atualizar, recarregar }: AcoesRecurso<ListaPedidosPainel>,
  aoChegarPedido: () => void,
) {
  const { renovar } = useSessao();
  // A casca do painel só mostra a tela com a sessão ativa, e troca a sessão a cada renovação.
  const { tokenAcesso } = useSessaoLojista();

  const reler = useEffectEvent(recarregar);
  const trocar = useEffectEvent((pedido: PedidoPainel) => atualizar((lista) => comPedidoAtual(lista, pedido)));
  const chegou = useEffectEvent((pedido: PedidoPainel) => {
    trocar(pedido);
    aoChegarPedido();
  });
  // Falhou: a sessão já mostra o que houve (sem conexão, ou encerrada e de volta ao login).
  const renovarSessao = useEffectEvent(() => void renovar().catch(() => undefined));

  useEffect(() => {
    const conexao = abrirCanal(canalPainel, () => ({ tokenAcesso }));
    conexao.aoSerDesconectadaPeloServidor(() => renovarSessao());
    acompanharCanal(conexao, () => reler(), [
      ouvinte(eventoPedidoRecebido, ({ pedido }) => chegou(pedido)),
      ouvinte(eventoPedidoAtualizadoPainel, ({ pedido }) => trocar(pedido)),
    ]);
    return conexao.desconectar;
  }, [tokenAcesso]);
}
