import type { ComponentProps } from 'react';

import { Botao } from '@/componentes/base/botao';
import { juntarClasses } from '@/utilitarios/juntar-classes';

interface PropriedadesBotaoLinha extends ComponentProps<typeof Botao> {
  /**
   * Travado, o botão não faz nada, mas continua focável (`aria-disabled`, e não `disabled`):
   * quem usa teclado não perde o lugar na lista enquanto uma ação termina.
   */
  readonly travado: boolean;
}

/** Botão pequeno de uma linha da lista do cardápio. */
export function BotaoLinha({ travado, onClick, className, ...resto }: PropriedadesBotaoLinha) {
  return (
    <Botao
      variante="secundario"
      aria-disabled={travado || undefined}
      onClick={travado ? undefined : onClick}
      className={juntarClasses(
        'min-h-11 px-2 text-sm md:px-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:border-borda aria-disabled:hover:bg-superficie',
        className,
      )}
      {...resto}
    />
  );
}
