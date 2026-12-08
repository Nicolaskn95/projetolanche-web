'use client';

import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import {
  eventoPedidoAtualizadoPainel,
  eventoPedidoCanceladoAutomaticamente,
  eventoPedidoRecebido,
  type PedidoPainel,
} from '@/contratos';
import { listarPedidosPainel } from '@/servicos/pedidos-painel.servico';
import { useSessao } from '@/sessao/provedor-sessao';

import { ouvinte } from './conexao-tempo-real';
import { useCanalPainelCompartilhado } from './provedor-tempo-real-painel';

type IdsDosNovos = ReadonlySet<string>;

const NENHUM: IdsDosNovos = new Set();

const ContextoPedidosNovos = createContext(0);

/** O pedido entra na contagem se está em `novo` (aguardando aceite) e sai se mudou de status; por id, repetir não conta duas vezes. */
function comPedido(ids: IdsDosNovos, pedido: PedidoPainel): IdsDosNovos {
  if (pedido.status !== 'novo') {
    return semPedido(ids, pedido);
  }
  return ids.has(pedido.id) ? ids : new Set(ids).add(pedido.id);
}

function semPedido(ids: IdsDosNovos, pedido: PedidoPainel): IdsDosNovos {
  if (!ids.has(pedido.id)) {
    return ids;
  }
  const restantes = new Set(ids);
  restantes.delete(pedido.id);
  return restantes;
}

/**
 * A quantidade de pedidos em `novo` para o sino da navegação (R4-4), em qualquer tela do painel. Usa
 * a conexão única do `/painel` (seção 3.8): relê `rotaListarPedidosPainel` a cada connect e acompanha
 * `pedido:recebido`, `pedido:atualizado` e `pedido:cancelado_automaticamente`. Falha na leitura:
 * sem contagem até a próxima, sem aviso.
 */
export function ProvedorPedidosNovos({ children }: { readonly children: ReactNode }) {
  const assinar = useCanalPainelCompartilhado()?.assinar;
  const { chamarAutenticado } = useSessao();
  const [ids, setIds] = useState(NENHUM);

  useEffect(() => {
    if (assinar === undefined) {
      return;
    }
    let ativo = true;
    const trocar = (novos: IdsDosNovos) => {
      if (ativo) {
        setIds(novos);
      }
    };
    const reler = () =>
      void chamarAutenticado(listarPedidosPainel).then(
        ({ pedidos }) => trocar(new Set(pedidos.filter(({ status }) => status === 'novo').map(({ id }) => id))),
        () => trocar(NENHUM),
      );
    const cancelar = assinar(reler, [
      ouvinte(eventoPedidoRecebido, ({ pedido }) => setIds((atuais) => comPedido(atuais, pedido))),
      ouvinte(eventoPedidoAtualizadoPainel, ({ pedido }) => setIds((atuais) => comPedido(atuais, pedido))),
      ouvinte(eventoPedidoCanceladoAutomaticamente, ({ pedido }) => setIds((atuais) => semPedido(atuais, pedido))),
    ]);
    return () => {
      ativo = false;
      cancelar();
    };
  }, [assinar, chamarAutenticado]);

  return <ContextoPedidosNovos.Provider value={ids.size}>{children}</ContextoPedidosNovos.Provider>;
}

/** Quantos pedidos aguardam aceite (`novo`); zero fora do provedor. */
export function usePedidosNovos(): number {
  return useContext(ContextoPedidosNovos);
}
