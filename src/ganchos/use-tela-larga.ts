'use client';

import { useCallback, useSyncExternalStore } from 'react';

export const CONSULTA_TABLET = '(min-width: 768px)';
export const CONSULTA_DESKTOP = '(min-width: 1024px)';

/** A tela atende à media query informada (padrão `md` do Tailwind). Sem `matchMedia`, vale como larga. */
export function useTelaLarga(consulta: string = CONSULTA_TABLET): boolean {
  const assinar = useCallback(
    (aoMudar: () => void) => {
      const midia = window.matchMedia?.(consulta);
      midia?.addEventListener('change', aoMudar);
      return () => midia?.removeEventListener('change', aoMudar);
    },
    [consulta],
  );
  return useSyncExternalStore(assinar, () => window.matchMedia?.(consulta).matches ?? true);
}
