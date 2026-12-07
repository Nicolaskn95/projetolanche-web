import type { ComponentProps } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { Girador } from './girador';

const ESTILO_BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-60';

const ESTILO_POR_VARIANTE = {
  primario: 'bg-texto text-fundo hover:opacity-85 active:opacity-75',
  secundario:
    'border border-borda bg-superficie text-texto hover:border-texto-suave hover:bg-fundo active:bg-borda/40',
  /** Ação que não se desfaz, como confirmar uma exclusão. */
  perigo: 'bg-erro text-fundo hover:opacity-85 active:opacity-75',
  /** Ação principal da página inicial: cobalto do site, igual nos temas claro e escuro. */
  site: 'bg-site-cobalto text-white hover:bg-site-eletrico active:opacity-75',
  /**
   * Botão de contorno da página inicial: só a borda; as cores vêm do `className` de cada seção,
   * sem disputar com as cores do tema da plataforma.
   */
  siteContorno: 'border',
} as const;

type VarianteBotao = keyof typeof ESTILO_POR_VARIANTE;

/** Classes do botão, também usadas por links com cara de botão (`LinkBotao`). */
export function classesBotao(variante: VarianteBotao, className?: string): string {
  return juntarClasses(ESTILO_BASE, ESTILO_POR_VARIANTE[variante], className);
}

interface PropriedadesBotao extends ComponentProps<'button'> {
  readonly variante?: VarianteBotao;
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
      className={classesBotao(variante, className)}
      {...resto}
    >
      {carregando && <Girador />}
      {carregando ? textoCarregando : children}
    </button>
  );
}
