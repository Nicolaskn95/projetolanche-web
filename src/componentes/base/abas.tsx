'use client';

import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

/** O que o ponto ao lado do nome da aba diz. */
export type MarcaAba = 'alterada' | 'erro';

interface Aba<T extends string> {
  readonly id: T;
  readonly nome: string;
  readonly marca?: MarcaAba;
}

interface PropriedadesAbas<T extends string> {
  /** Nome do conjunto para o leitor de tela. */
  readonly rotulo: string;
  readonly abas: readonly Aba<T>[];
  readonly atual: T;
  readonly aoEscolher: (aba: T) => void;
  /** O conteúdo da aba aberta. */
  readonly children: ReactNode;
}

const MARCAS: Readonly<Record<MarcaAba, { readonly cor: string; readonly texto: string }>> = {
  alterada: { cor: 'bg-alerta', texto: '(alterações não salvas)' },
  erro: { cor: 'bg-erro', texto: '(campo com erro)' },
};

/** A aba que cada tecla abre, a partir da atual; `undefined` nas teclas que não trocam de aba. */
function destino(tecla: string, indice: number, total: number): number | undefined {
  const destinos: Readonly<Record<string, number>> = {
    ArrowRight: (indice + 1) % total,
    ArrowLeft: (indice + total - 1) % total,
    Home: 0,
    End: total - 1,
  };
  return destinos[tecla];
}

/**
 * Abas horizontais: no celular a barra rola para o lado. As setas, Home e End trocam de aba, e só a aberta fica na
 * ordem do Tab. Só o conteúdo da aba aberta existe na tela: quem usa guarda fora dela o que não pode se perder.
 */
export function Abas<T extends string>({ rotulo, abas, atual, aoEscolher, children }: PropriedadesAbas<T>) {
  const lista = useRef<HTMLDivElement>(null);

  // No celular a aba aberta pode estar fora da barra, inclusive quando quem a abriu foi um erro de validação.
  useEffect(() => {
    const barra = lista.current!;
    const aberta = barra.querySelector<HTMLElement>('[aria-selected="true"]')!;
    barra.scrollLeft = aberta.offsetLeft - (barra.clientWidth - aberta.offsetWidth) / 2;
  }, [atual]);

  function aoTeclar(evento: KeyboardEvent) {
    const indice = destino(evento.key, abas.findIndex(({ id }) => id === atual), abas.length);
    if (indice === undefined) {
      return;
    }
    evento.preventDefault();
    aoEscolher(abas[indice].id);
    lista.current!.querySelectorAll<HTMLElement>('[role="tab"]')[indice].focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={lista}
        role="tablist"
        aria-label={rotulo}
        onKeyDown={aoTeclar}
        className="relative -mx-4 flex gap-1 overflow-x-auto scroll-smooth border-b border-borda px-4 motion-reduce:scroll-auto md:mx-0 md:px-0"
      >
        {abas.map(({ id, nome, marca }) => {
          const aberta = id === atual;
          return (
            <button
              key={id}
              id={`aba-${id}`}
              type="button"
              role="tab"
              aria-selected={aberta}
              aria-controls={aberta ? `painel-${id}` : undefined}
              tabIndex={aberta ? 0 : -1}
              onClick={() => aoEscolher(id)}
              className={juntarClasses(
                'inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 text-base font-semibold whitespace-nowrap transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-texto',
                aberta ? 'border-texto text-texto' : 'border-transparent text-texto-suave hover:text-texto',
              )}
            >
              {nome}
              {marca !== undefined && (
                <>
                  <span aria-hidden="true" data-marca={marca} className={juntarClasses('size-2 rounded-full', MARCAS[marca].cor)} />
                  <span className="sr-only">{MARCAS[marca].texto}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div id={`painel-${atual}`} role="tabpanel" aria-labelledby={`aba-${atual}`}>
        {children}
      </div>
    </div>
  );
}
