'use client';

import { createContext, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';

import { criarAlertaSonoro } from './alerta-sonoro';
import { guardarPreferenciaSom, lerPreferenciaSom, type PreferenciaSom } from './preferencia-som';

interface ValorSom {
  /** O lojista já escolheu "Ativar som" ou "Agora não" (agora ou em visita anterior neste aparelho). */
  readonly escolhido: boolean;
  /** "Ativar som": libera o áudio no próprio clique e liga. */
  readonly ativar: () => void;
  /** "Agora não": som desligado, sem liberar o áudio. */
  readonly recusar: () => void;
  readonly ligado: boolean;
  readonly alternar: () => void;
  readonly tocar: () => void;
  readonly tocarCancelamento: () => void;
}

const ContextoSom = createContext<ValorSom | null>(null);

/**
 * O alerta sonoro do painel inteiro (RF09, R4-3, R4-11). O navegador só toca som depois de um
 * gesto do usuário: "Ativar som" (ou ligar pelo ícone) libera o áudio no próprio clique. Antes da
 * escolha nada toca e um gesto qualquer não libera nada. A escolha (feita e ligado) fica no aparelho;
 * depois de recarregar com o som ligado, o primeiro gesto em qualquer lugar libera o áudio.
 * Desligado, nenhum alerta toca, mas os avisos em texto seguem.
 */
export function ProvedorSom({ children }: { readonly children: ReactNode }) {
  const [alerta] = useState(criarAlertaSonoro);
  const [preferencia, setPreferencia] = useState(lerPreferenciaSom);
  const [liberado, setLiberado] = useState(false);
  const { escolhido, ligado } = preferencia;

  const escolher = useCallback((nova: PreferenciaSom) => {
    guardarPreferenciaSom(nova);
    setPreferencia(nova);
  }, []);
  const liberar = useCallback(() => {
    alerta.ativar();
    setLiberado(true);
  }, [alerta]);
  const ativar = useCallback(() => {
    liberar();
    escolher({ escolhido: true, ligado: true });
  }, [liberar, escolher]);
  const recusar = useCallback(() => escolher({ escolhido: true, ligado: false }), [escolher]);
  const alternar = useCallback(() => {
    if (!ligado) {
      liberar();
    }
    escolher({ escolhido: true, ligado: !ligado });
  }, [ligado, liberar, escolher]);

  const esperaGesto = escolhido && ligado && !liberado;
  useEffect(() => {
    if (!esperaGesto) {
      return;
    }
    window.addEventListener('pointerdown', liberar);
    window.addEventListener('keydown', liberar);
    return () => {
      window.removeEventListener('pointerdown', liberar);
      window.removeEventListener('keydown', liberar);
    };
  }, [esperaGesto, liberar]);

  const tocar = useCallback(() => {
    if (ligado) {
      alerta.tocar();
    }
  }, [alerta, ligado]);
  const tocarCancelamento = useCallback(() => {
    if (ligado) {
      alerta.tocarCancelamento();
    }
  }, [alerta, ligado]);

  const valor = useMemo(
    () => ({ escolhido, ativar, recusar, ligado, alternar, tocar, tocarCancelamento }),
    [escolhido, ativar, recusar, ligado, alternar, tocar, tocarCancelamento],
  );
  return <ContextoSom.Provider value={valor}>{children}</ContextoSom.Provider>;
}

/** O alerta sonoro do painel; só funciona dentro de `ProvedorSom`. */
export function useAlertaSonoro(): ValorSom {
  return useContextoObrigatorio(ContextoSom, 'useAlertaSonoro', 'ProvedorSom');
}
