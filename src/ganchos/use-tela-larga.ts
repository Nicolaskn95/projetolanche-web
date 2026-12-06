'use client';

import { useSyncExternalStore } from 'react';

const CONSULTA_TABLET = '(min-width: 768px)';

function assinar(aoMudar: () => void) {
  const consulta = window.matchMedia?.(CONSULTA_TABLET);
  consulta?.addEventListener('change', aoMudar);
  return () => consulta?.removeEventListener('change', aoMudar);
}

/** A tela tem largura de tablet ou mais (o ponto `md` do Tailwind). Sem `matchMedia`, vale como larga. Só roda no navegador: a casca só monta a navegação depois da sessão. */
export function useTelaLarga(): boolean {
  return useSyncExternalStore(assinar, () => window.matchMedia?.(CONSULTA_TABLET).matches ?? true);
}
