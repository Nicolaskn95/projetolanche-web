import { useSyncExternalStore } from 'react';

const semAssinatura = () => () => {};

/**
 * Se a tela já está no navegador. No HTML do servidor não há aparelho (carrinho, dados lembrados):
 * o que depende dele só aparece depois da hidratação.
 */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  );
}
