'use client';

import { useCallback, useEffect, useState } from 'react';

import { criarAlertaSonoro } from './alerta-sonoro';

/**
 * O alerta sonoro do Kanban (RF09). O navegador só toca som depois de um gesto do usuário:
 * `ativo` fica `false` até o primeiro toque, clique ou tecla na tela (ou `ativar`, no botão
 * "Ativar som"). `tocar` antes disso não faz nada. `ligado` é a escolha do lojista no ícone de
 * som: desligado, nenhum alerta toca, mas os avisos em texto seguem.
 */
export function useAlertaSonoro() {
  const [alerta] = useState(criarAlertaSonoro);
  const [ativo, setAtivo] = useState(false);
  const [ligado, setLigado] = useState(true);

  const ativar = useCallback(() => {
    alerta.ativar();
    setAtivo(true);
  }, [alerta]);

  useEffect(() => {
    window.addEventListener('pointerdown', ativar);
    window.addEventListener('keydown', ativar);
    return () => {
      window.removeEventListener('pointerdown', ativar);
      window.removeEventListener('keydown', ativar);
    };
  }, [ativar]);

  const alternar = useCallback(() => setLigado((atual) => !atual), []);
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

  return { ativo, ativar, ligado, alternar, tocar, tocarCancelamento };
}
