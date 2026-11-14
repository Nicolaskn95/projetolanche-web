import Link from 'next/link';
import type { ComponentProps } from 'react';

import { classesBotao } from './botao';

interface PropriedadesLinkBotao extends ComponentProps<typeof Link> {
  readonly variante?: Parameters<typeof classesBotao>[0];
}

/** Link de navegação com a aparência do botão. */
export function LinkBotao({ variante = 'primario', className, ...propriedades }: PropriedadesLinkBotao) {
  return <Link className={classesBotao(variante, className)} {...propriedades} />;
}
