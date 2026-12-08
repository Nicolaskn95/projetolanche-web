'use client';

import { createContext, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';

import { criarAlertaSonoro } from './alerta-sonoro';
import { guardarPreferenciaSom, lerPreferenciaSom } from './preferencia-som';

interface ValorSom {
  /** O ícone de som no lugar do convite "Ativar som": já ativado agora ou lembrado de antes. */
  readonly ativo: boolean;
  readonly ativar: () => void;
  readonly ligado: boolean;
  readonly alternar: () => void;
  readonly tocar: () => void;
  readonly tocarCancelamento: () => void;
}

const ContextoSom = createContext<ValorSom | null>(null);

/**
 * O alerta sonoro do painel inteiro (RF09, R4-3). O navegador só toca som depois de um gesto do
 * usuário: o primeiro toque, clique ou tecla em qualquer lugar do painel (ou `ativar`, no botão
 * "Ativar som") libera o áudio. Sair de Pedidos e voltar não pede de novo; a escolha (ativado e
 * ligado) fica no aparelho, e depois de recarregar o ícone já aparece e o som volta no primeiro
 * gesto. `tocar` antes do gesto não faz nada. Desligado, nenhum alerta toca, mas os avisos em texto seguem.
 */
export function ProvedorSom({ children }: { readonly children: ReactNode }) {
  const [alerta] = useState(criarAlertaSonoro);
  const [lembrada] = useState(lerPreferenciaSom);
  const [liberado, setLiberado] = useState(false);
  const [ligado, setLigado] = useState(lembrada.ligado);
  const ativo = liberado || lembrada.ativado;

  const ativar = useCallback(() => {
    alerta.ativar();
    setLiberado(true);
    guardarPreferenciaSom({ ativado: true, ligado });
  }, [alerta, ligado]);

  useEffect(() => {
    if (liberado) {
      return;
    }
    window.addEventListener('pointerdown', ativar);
    window.addEventListener('keydown', ativar);
    return () => {
      window.removeEventListener('pointerdown', ativar);
      window.removeEventListener('keydown', ativar);
    };
  }, [ativar, liberado]);

  const alternar = useCallback(() => {
    guardarPreferenciaSom({ ativado: true, ligado: !ligado });
    setLigado(!ligado);
  }, [ligado]);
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
    () => ({ ativo, ativar, ligado, alternar, tocar, tocarCancelamento }),
    [ativo, ativar, ligado, alternar, tocar, tocarCancelamento],
  );
  return <ContextoSom.Provider value={valor}>{children}</ContextoSom.Provider>;
}

/** O alerta sonoro do painel; só funciona dentro de `ProvedorSom`. */
export function useAlertaSonoro(): ValorSom {
  return useContextoObrigatorio(ContextoSom, 'useAlertaSonoro', 'ProvedorSom');
}
