'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Devolve uma função de identidade estável que sempre chama a versão mais recente de `funcao`.
 * Serve a ouvintes criados uma vez dentro de um Effect e chamados depois, fora dele (onde um
 * `useEffectEvent` não pode ser chamado).
 */
export function useFuncaoEstavel<A extends unknown[], R>(funcao: (...args: A) => R): (...args: A) => R {
  const ultima = useRef(funcao);
  useEffect(() => {
    ultima.current = funcao;
  });
  return useCallback((...args: A) => ultima.current(...args), []);
}
