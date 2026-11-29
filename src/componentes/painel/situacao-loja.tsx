'use client';

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';

import type { AssinaturaLoja } from '@/contratos';
import { ouvirPainelSomenteLeitura } from '@/servicos/api/aviso-somente-leitura';
import { obterAssinatura } from '@/servicos/assinatura.servico';
import { useSessao } from '@/sessao/provedor-sessao';

interface ValorSituacaoLoja {
  readonly assinatura: AssinaturaLoja | null;
}

const ContextoSituacaoLoja = createContext<ValorSituacaoLoja>({ assinatura: null });

/**
 * Lê a assinatura da loja ao abrir o painel e a cada troca de tela (RF33), e de novo quando o servidor
 * recusa uma alteração com `PAINEL_SOMENTE_LEITURA`. Falha na leitura mantém o que já se sabia.
 */
export function ProvedorSituacaoLoja({ children }: { readonly children: ReactNode }) {
  const { estado, chamarAutenticado } = useSessao();
  const caminho = usePathname();
  const ativa = estado.situacao === 'ativa';
  const [assinatura, setAssinatura] = useState<AssinaturaLoja | null>(null);
  // Um objeto novo a cada recusa faz o efeito ler de novo.
  const [leitura, setLeitura] = useState({});

  useEffect(() => ouvirPainelSomenteLeitura(() => setLeitura({})), []);

  const lerAssinatura = useCallback(
    () => chamarAutenticado(obterAssinatura).then(setAssinatura, () => undefined),
    [chamarAutenticado],
  );

  useEffect(() => {
    if (ativa) {
      void lerAssinatura();
    }
  }, [ativa, caminho, leitura, lerAssinatura]);

  const valor = useMemo(() => ({ assinatura }), [assinatura]);
  return <ContextoSituacaoLoja.Provider value={valor}>{children}</ContextoSituacaoLoja.Provider>;
}

/** A assinatura lida pelo layout do painel; `null` enquanto não houve leitura. */
export function useAssinaturaDoPainel(): AssinaturaLoja | null {
  return useContext(ContextoSituacaoLoja).assinatura;
}

/** Painel somente leitura: a loja está `bloqueada`, por falta de pagamento ou pelo Super Admin (RF33, RF14). */
export function useSomenteLeitura(): boolean {
  return useAssinaturaDoPainel()?.situacaoLoja === 'bloqueada';
}
