'use client';

import { createContext, type ReactNode, useCallback, useMemo, useRef, useState } from 'react';

import type { PedidoPainel } from '@/contratos';
import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';

import {
  guardarNotificacaoLigada,
  lerNotificacaoLigada,
  lerPermissao,
  mostrarNotificacao,
  pedirPermissao,
  type Permissao,
} from './notificacao-do-sistema';

/** O que o interruptor do menu mostra (S4-23). */
export type SituacaoNotificacao = 'desligada' | 'ligada' | 'bloqueada' | 'indisponivel';

interface ValorNotificacao {
  readonly situacao: SituacaoNotificacao;
  /** Liga (pedindo a permissão no clique, se ainda não foi dada) ou desliga. */
  readonly alternar: () => Promise<void>;
  /** Relê a permissão do navegador (ao abrir o menu). */
  readonly reler: () => void;
  /** Mostra a notificação do pedido, se ligada e permitida; uma vez por id. */
  readonly notificar: (pedido: PedidoPainel, aoClicar: () => void) => void;
}

const ContextoNotificacao = createContext<ValorNotificacao | null>(null);

function situacaoDe(ligada: boolean, permissao: Permissao, falhou: boolean): SituacaoNotificacao {
  if (permissao === 'indisponivel' || falhou) {
    return 'indisponivel';
  }
  if (permissao === 'denied') {
    return 'bloqueada';
  }
  return ligada && permissao === 'granted' ? 'ligada' : 'desligada';
}

/**
 * A notificação do sistema para pedido novo (R4-18, S4-22): preferência só neste aparelho,
 * desligada por padrão, e a permissão do navegador. Sem service worker: só com o painel aberto.
 */
export function ProvedorNotificacao({ children }: { readonly children: ReactNode }) {
  const [ligada, setLigada] = useState(lerNotificacaoLigada);
  const [permissao, setPermissao] = useState<Permissao>(lerPermissao);
  const [falhou, setFalhou] = useState(false);
  const jaNotificados = useRef(new Set<string>());

  const escolher = useCallback((nova: boolean) => {
    guardarNotificacaoLigada(nova);
    setLigada(nova);
  }, []);
  const reler = useCallback(() => setPermissao(lerPermissao()), []);
  const alternar = useCallback(async () => {
    if (situacaoDe(ligada, permissao, falhou) === 'ligada') {
      return escolher(false);
    }
    const atual = lerPermissao() === 'default' ? await pedirPermissao() : lerPermissao();
    setPermissao(atual);
    escolher(atual === 'granted');
  }, [ligada, permissao, falhou, escolher]);
  const notificar = useCallback(
    (pedido: PedidoPainel, aoClicar: () => void) => {
      const atual = lerPermissao();
      setPermissao(atual);
      if (!ligada || atual !== 'granted' || falhou || jaNotificados.current.has(pedido.id)) {
        return;
      }
      jaNotificados.current.add(pedido.id);
      setFalhou(!mostrarNotificacao(pedido, aoClicar));
    },
    [ligada, falhou],
  );

  const situacao = situacaoDe(ligada, permissao, falhou);
  const valor = useMemo(() => ({ situacao, alternar, reler, notificar }), [situacao, alternar, reler, notificar]);
  return <ContextoNotificacao.Provider value={valor}>{children}</ContextoNotificacao.Provider>;
}

/** A notificação do sistema do painel; só funciona dentro de `ProvedorNotificacao`. */
export function useNotificacao(): ValorNotificacao {
  return useContextoObrigatorio(ContextoNotificacao, 'useNotificacao', 'ProvedorNotificacao');
}
