'use client';

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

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

/** Os pedidos em `novo`, por id. */
type PedidosDosNovos = ReadonlyMap<string, PedidoPainel>;

const NENHUM: PedidosDosNovos = new Map();
const SEM_PEDIDOS: readonly PedidoPainel[] = [];

const ContextoPedidosNovos = createContext(SEM_PEDIDOS);

/** O pedido entra se está em `novo` (aguardando aceite) e sai se mudou de status; por id, repetir não conta duas vezes. */
function comPedido(pedidos: PedidosDosNovos, pedido: PedidoPainel): PedidosDosNovos {
  if (pedido.status !== 'novo') {
    return semPedido(pedidos, pedido);
  }
  return new Map(pedidos).set(pedido.id, pedido);
}

function semPedido(pedidos: PedidosDosNovos, pedido: PedidoPainel): PedidosDosNovos {
  if (!pedidos.has(pedido.id)) {
    return pedidos;
  }
  const restantes = new Map(pedidos);
  restantes.delete(pedido.id);
  return restantes;
}

/** A ordem da coluna Novo: do mais antigo ao mais novo. */
function porCriacao(pedidos: PedidosDosNovos): readonly PedidoPainel[] {
  return [...pedidos.values()].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
}

/**
 * Os pedidos em `novo` para a bolinha da navegação e o sino da barra de cima (R4-4, R4-10), em qualquer tela do painel. Usa
 * a conexão única do `/painel` (seção 3.8): relê `rotaListarPedidosPainel` a cada connect e acompanha
 * `pedido:recebido`, `pedido:atualizado` e `pedido:cancelado_automaticamente`. Falha na leitura:
 * sem contagem até a próxima, sem aviso.
 */
export function ProvedorPedidosNovos({ children }: { readonly children: ReactNode }) {
  const assinar = useCanalPainelCompartilhado()?.assinar;
  const { chamarAutenticado } = useSessao();
  const [pedidos, setPedidos] = useState(NENHUM);

  useEffect(() => {
    if (assinar === undefined) {
      return;
    }
    let ativo = true;
    const trocar = (novos: PedidosDosNovos) => {
      if (ativo) {
        setPedidos(novos);
      }
    };
    const reler = () =>
      void chamarAutenticado(listarPedidosPainel).then(
        (lista) => trocar(new Map(lista.pedidos.filter(({ status }) => status === 'novo').map((pedido) => [pedido.id, pedido]))),
        () => trocar(NENHUM),
      );
    const cancelar = assinar(reler, [
      ouvinte(eventoPedidoRecebido, ({ pedido }) => setPedidos((atuais) => comPedido(atuais, pedido))),
      ouvinte(eventoPedidoAtualizadoPainel, ({ pedido }) => setPedidos((atuais) => comPedido(atuais, pedido))),
      ouvinte(eventoPedidoCanceladoAutomaticamente, ({ pedido }) => setPedidos((atuais) => semPedido(atuais, pedido))),
    ]);
    return () => {
      ativo = false;
      cancelar();
    };
  }, [assinar, chamarAutenticado]);

  const ordenados = useMemo(() => porCriacao(pedidos), [pedidos]);
  return <ContextoPedidosNovos.Provider value={ordenados}>{children}</ContextoPedidosNovos.Provider>;
}

/** Os pedidos que aguardam aceite (`novo`), do mais antigo ao mais novo; vazia fora do provedor. */
export function useListaPedidosNovos(): readonly PedidoPainel[] {
  return useContext(ContextoPedidosNovos);
}

/** Quantos pedidos aguardam aceite (`novo`); zero fora do provedor. */
export function usePedidosNovos(): number {
  return useListaPedidosNovos().length;
}
