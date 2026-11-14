'use client';

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import {
  criarGerenciadorSessao,
  ESTADO_INICIAL_SESSAO,
  type EstadoSessao,
  type GerenciadorSessao,
} from './gerenciador-sessao';

export interface ValorSessao {
  readonly estado: EstadoSessao;
  readonly chamarAutenticado: GerenciadorSessao['chamarAutenticado'];
  readonly sair: GerenciadorSessao['sair'];
}

const ContextoSessao = createContext<ValorSessao | null>(null);

/**
 * Provedor da sessão do painel: ao montar, renova pelo cookie; mantém o token de acesso só
 * em memória e o renova pouco antes de expirar (seção 5.2 do ARQUITETURA.md).
 */
export function ProvedorSessao({ children }: { readonly children: ReactNode }) {
  const [estado, setEstado] = useState(ESTADO_INICIAL_SESSAO);
  const [gerenciador] = useState(() => criarGerenciadorSessao(setEstado));

  useEffect(() => {
    void gerenciador.iniciar();
    return gerenciador.descartar;
  }, [gerenciador]);

  const valor = useMemo<ValorSessao>(
    () => ({
      estado,
      chamarAutenticado: gerenciador.chamarAutenticado,
      sair: gerenciador.sair,
    }),
    [estado, gerenciador],
  );

  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>;
}

/** Sessão do painel. Só funciona dentro de `ProvedorSessao`. */
export function useSessao(): ValorSessao {
  const valor = useContext(ContextoSessao);
  if (!valor) {
    throw new Error('useSessao precisa estar dentro de ProvedorSessao.');
  }
  return valor;
}
