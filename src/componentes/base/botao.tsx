import type { ButtonHTMLAttributes } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { Girador } from './girador';

const ESTILO_BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-60';

const ESTILO_POR_VARIANTE = {
  primario: 'bg-texto text-fundo hover:opacity-85 active:opacity-75',
  secundario:
    'border border-borda bg-superficie text-texto hover:border-texto-suave hover:bg-fundo active:bg-borda/40',
} as const;

interface PropriedadesBotao extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variante?: keyof typeof ESTILO_POR_VARIANTE;
  /** Presente, o botão está carregando: fica travado e mostra este texto no lugar do rótulo. */
  readonly textoCarregando?: string;
}

/** Botão da plataforma, com os estados padrão, foco visível, travado e carregando. */
export function Botao({
  variante = 'primario',
  textoCarregando,
  disabled,
  className,
  children,
  type = 'button',
  ...resto
}: PropriedadesBotao) {
  const carregando = textoCarregando !== undefined;
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      className={juntarClasses(ESTILO_BASE, ESTILO_POR_VARIANTE[variante], className)}
      {...resto}
    >
      {carregando && <Girador />}
      {carregando ? textoCarregando : children}
    </button>
  );
}
