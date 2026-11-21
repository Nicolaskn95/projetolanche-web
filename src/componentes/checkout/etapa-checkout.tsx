import { type ReactNode, useId } from 'react';

import { FOCO_LOJA } from '@/componentes/cardapio/estilos-loja';

/** Um passo do checkout, na ordem em que o cliente preenche, com o número dele. */
export function EtapaCheckout({ numero, titulo, children }: { readonly numero: number; readonly titulo: string; readonly children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="flex items-center gap-3 font-titulo text-xl font-extrabold tracking-tight">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-principal text-base text-principal-contraste">
          {numero}
        </span>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

interface PropriedadesResumoEtapa {
  readonly titulo: string;
  readonly detalhe: string;
  /** Nome do botão para o leitor de tela; o texto visível é "Alterar". */
  readonly rotuloAlterar: string;
  readonly aoAlterar: () => void;
}

/** O passo já preenchido, em duas linhas, com o botão para voltar a ele. */
export function ResumoEtapa({ titulo, detalhe, rotuloAlterar, aoAlterar }: PropriedadesResumoEtapa) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-borda bg-superficie py-3 pr-2 pl-4">
      <p className="flex min-w-0 flex-col">
        <span className="font-semibold break-words">{titulo}</span>{' '}
        <span className="text-sm text-texto-suave">{detalhe}</span>
      </p>
      <button
        type="button"
        aria-label={rotuloAlterar}
        onClick={aoAlterar}
        className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold underline decoration-borda decoration-2 underline-offset-4 hover:bg-fundo hover:decoration-texto active:bg-borda ${FOCO_LOJA}`}
      >
        Alterar
      </button>
    </div>
  );
}
