'use client';

import type { ReactNode, SyntheticEvent } from 'react';

/** Abre o `<dialog>` como modal assim que ele entra na página. */
function abrirComoModal(dialogo: HTMLDialogElement | null) {
  dialogo?.showModal();
}

/** Fecha a folha em que está o elemento tocado; fora de uma folha, não faz nada. */
export function fecharFolha(evento: SyntheticEvent<Element>) {
  evento.currentTarget.closest('dialog')?.close();
}

interface PropriedadesFolha {
  /** `id` do título que dá nome à folha. */
  readonly idTitulo: string;
  /** A folha foi fechada, por qualquer caminho (botões, fundo ou Esc). */
  readonly aoFechar: () => void;
  readonly children: ReactNode;
}

/**
 * Folha do cardápio: modal nativo (`showModal`), que prende o foco, fecha com Esc ou com um
 * toque no fundo e devolve o foco a quem abriu. No celular sobe do pé da tela; a partir do
 * tablet fica no meio. Os botões de dentro fecham com `fecharFolha`.
 */
export function Folha({ idTitulo, aoFechar, children }: PropriedadesFolha) {
  return (
    <dialog
      ref={abrirComoModal}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(evento) => evento.target === evento.currentTarget && evento.currentTarget.close()}
      className="folha mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl overflow-hidden rounded-t-3xl bg-superficie text-texto shadow-xl backdrop:bg-black/60 md:my-auto md:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col">{children}</div>
    </dialog>
  );
}

/** Botão redondo de fechar, no canto da folha. */
export function BotaoFecharFolha() {
  return (
    <button
      type="button"
      aria-label="Fechar"
      onClick={fecharFolha}
      className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-superficie text-2xl leading-none shadow-md hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto active:bg-borda"
    >
      <span aria-hidden>×</span>
    </button>
  );
}
