'use client';

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { obterLoja } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';

interface ValorLojaDoPainel {
  readonly loja: LojaPainel | null;
  /** Telas que salvam a loja (Aparência, Loja) entregam a loja salva aqui. */
  readonly entregar: (loja: LojaPainel) => void;
}

const ContextoLojaDoPainel = createContext<ValorLojaDoPainel>({ loja: null, entregar: () => undefined });

/**
 * Lê a loja uma vez ao abrir o painel (S4-11) e a guarda para o avatar e o nome da loja nas barras.
 * Falha na leitura não mostra aviso: valem os dados da sessão.
 */
export function ProvedorLojaDoPainel({ children }: { readonly children: ReactNode }) {
  const { estado, chamarAutenticado } = useSessao();
  const ativa = estado.situacao === 'ativa';
  const [loja, setLoja] = useState<LojaPainel | null>(null);

  useEffect(() => {
    if (ativa) {
      chamarAutenticado(obterLoja).then(setLoja, () => undefined);
    }
  }, [ativa, chamarAutenticado]);

  const valor = useMemo(() => ({ loja, entregar: setLoja }), [loja]);
  return <ContextoLojaDoPainel.Provider value={valor}>{children}</ContextoLojaDoPainel.Provider>;
}

/** Entrega a loja salva ao provedor; sem provedor, não faz nada. */
export function useEntregarLoja(): (loja: LojaPainel) => void {
  return useContext(ContextoLojaDoPainel).entregar;
}

/** Nome e logo da loja: os da leitura da loja, ou o nome da sessão (sem logo) enquanto ela não chega. */
export function useIdentidadeLoja(nomeDaSessao: string): { readonly nome: string; readonly logoUrl: string | null } {
  const { loja } = useContext(ContextoLojaDoPainel);
  return loja === null ? { nome: nomeDaSessao, logoUrl: null } : { nome: loja.nome, logoUrl: loja.logoUrl };
}
