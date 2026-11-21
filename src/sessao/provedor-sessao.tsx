'use client';

import { createContext, type ReactNode, useEffect, useMemo, useState } from 'react';

import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';

import {
  criarGerenciadorSessao,
  ESTADO_INICIAL_SESSAO,
  type EstadoSessao,
  type GerenciadorSessao,
} from './gerenciador-sessao';
import { retirarSessaoRecemCriada } from './sessao-recem-criada';

export interface ValorSessao {
  readonly estado: EstadoSessao;
  readonly chamarAutenticado: GerenciadorSessao['chamarAutenticado'];
  readonly renovar: GerenciadorSessao['renovar'];
  readonly sair: GerenciadorSessao['sair'];
}

const ContextoSessao = createContext<ValorSessao | null>(null);

/**
 * Provedor da sessão do painel: ao montar, usa a sessão recém-criada pelo login ou cadastro,
 * se houver, ou renova pelo cookie; mantém o token de acesso só
 * em memória e o renova pouco antes de expirar (seção 5.2 do ARQUITETURA.md).
 */
export function ProvedorSessao({ children }: { readonly children: ReactNode }) {
  const [estado, setEstado] = useState(ESTADO_INICIAL_SESSAO);
  const [gerenciador] = useState(() => criarGerenciadorSessao(setEstado));

  useEffect(() => {
    void gerenciador.iniciar(retirarSessaoRecemCriada());
    return gerenciador.descartar;
  }, [gerenciador]);

  const valor = useMemo<ValorSessao>(
    () => ({
      estado,
      chamarAutenticado: gerenciador.chamarAutenticado,
      renovar: gerenciador.renovar,
      sair: gerenciador.sair,
    }),
    [estado, gerenciador],
  );

  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>;
}

/** Sessão do painel. Só funciona dentro de `ProvedorSessao`. */
export function useSessao(): ValorSessao {
  return useContextoObrigatorio(ContextoSessao, 'useSessao', 'ProvedorSessao');
}
