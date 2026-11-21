'use client';

import { useCallback, useEffect, useState } from 'react';

import { criarAlertaSonoro } from './alerta-sonoro';

/**
 * O alerta sonoro do Kanban (RF09). O navegador só toca som depois de um gesto do usuário:
 * `ativo` fica `false` até o primeiro toque, clique ou tecla na tela (ou `ativar`, no botão
 * "Ativar som"). `tocar` antes disso não faz nada.
 */
export function useAlertaSonoro() {
  const [alerta] = useState(criarAlertaSonoro);
  const [ativo, setAtivo] = useState(false);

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

  return { ativo, ativar, tocar: alerta.tocar };
}
