import type { MouseEvent } from 'react';

interface PropriedadesCaixaMensagem {
  readonly titulo: string;
  readonly texto: string;
  /** `vazio`: lista sem itens; `alerta`: situação que impede a loja de funcionar. */
  readonly tom: 'vazio' | 'alerta';
  /** Link opcional abaixo do texto; `aoClicar` assume a navegação, o `href` vale sem JavaScript. */
  readonly acao?: { readonly rotulo: string; readonly href: string; readonly aoClicar?: (evento: MouseEvent<HTMLAnchorElement>) => void };
}

const CLASSES_DO_TOM = {
  vazio: { caixa: 'gap-2 border-dashed border-borda px-6 py-12 text-center', texto: 'text-texto-suave' },
  alerta: {
    caixa: 'gap-1 border-alerta/40 bg-alerta-fundo px-5 py-4 text-alerta md:px-8',
    texto: 'max-w-prose text-base leading-relaxed',
  },
} as const;

/** Caixa fixa com um título e um texto curto, sem tomar o foco; a ação, se houver, é um link. */
export function CaixaMensagem({ titulo, texto, tom, acao }: PropriedadesCaixaMensagem) {
  const classes = CLASSES_DO_TOM[tom];
  return (
    <section className={`flex flex-col rounded-2xl border ${classes.caixa}`}>
      <h2 className="font-titulo text-xl font-bold">{titulo}</h2>
      <p className={classes.texto}>{texto}</p>
      {acao && (
        <a
          href={acao.href}
          onClick={acao.aoClicar}
          className="mt-2 inline-flex min-h-11 w-fit items-center font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          {acao.rotulo}
        </a>
      )}
    </section>
  );
}
