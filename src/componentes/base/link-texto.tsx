import Link from 'next/link';
import type { ComponentProps } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

/** Link no meio do texto: sublinhado, com hover e foco visível. */
export function LinkTexto({ className, ...propriedades }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={juntarClasses(
        'font-semibold text-texto underline decoration-borda decoration-2 underline-offset-4 transition-colors hover:decoration-texto focus-visible:rounded-sm focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto',
        className,
      )}
      {...propriedades}
    />
  );
}
