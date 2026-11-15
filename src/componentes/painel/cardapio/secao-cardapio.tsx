import { type ReactNode, type Ref, useId } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import type { AvisoAcao } from '@/ganchos/use-acao-por-vez';

interface PropriedadesSecaoCardapio {
  readonly titulo: string;
  readonly descricao: string;
  /** O erro ou o anúncio da última ação da seção. */
  readonly aviso: AvisoAcao;
  /** O título recebe o foco quando o item com foco sai da tela (ex: depois de excluir). */
  readonly refTitulo: Ref<HTMLHeadingElement>;
  readonly children: ReactNode;
}

/**
 * Uma parte da tela de gestão do cardápio num cartão: título, explicação, o erro da última
 * ação e o anúncio dela para o leitor de tela.
 */
export function SecaoCardapio({ titulo, descricao, aviso, refTitulo, children }: PropriedadesSecaoCardapio) {
  const idTitulo = useId();
  return (
    <section
      aria-labelledby={idTitulo}
      className="flex flex-col gap-6 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          ref={refTitulo}
          id={idTitulo}
          tabIndex={-1}
          className="font-titulo text-xl font-bold tracking-tight focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto md:text-2xl"
        >
          {titulo}
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">{descricao}</p>
      </div>

      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
        {aviso.anuncio}
      </p>

      {children}
    </section>
  );
}

/** O que a lista mostra quando ainda não tem nada: o que falta e por onde começar. */
export function ListaVazia({ titulo, texto }: { readonly titulo: string; readonly texto: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-dashed border-borda px-5 py-8 text-center">
      <p className="font-titulo text-lg font-bold">{titulo}</p>
      <p className="text-texto-suave">{texto}</p>
    </div>
  );
}
