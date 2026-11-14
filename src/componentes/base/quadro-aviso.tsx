'use client';

import { type ReactNode, useId } from 'react';

interface PropriedadesQuadroAviso {
  readonly titulo: string;
  readonly texto: string;
  /** Ações do aviso (links ou botões). */
  readonly children?: ReactNode;
}

/** Põe o foco no quadro assim que ele aparece, para o leitor de tela anunciar a mudança. */
function focarAoMostrar(elemento: HTMLElement | null) {
  elemento?.focus();
}

/**
 * Quadro que toma o lugar de um formulário quando a tela muda de estado (pedido enviado,
 * link inválido). Recebe o foco ao aparecer.
 */
export function QuadroAviso({ titulo, texto, children }: PropriedadesQuadroAviso) {
  const idTitulo = useId();
  return (
    <section
      ref={focarAoMostrar}
      tabIndex={-1}
      aria-labelledby={idTitulo}
      className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-6 shadow-xs focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto md:p-8"
    >
      <div className="flex flex-col gap-2">
        <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
          {titulo}
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">{texto}</p>
      </div>
      {children}
    </section>
  );
}
