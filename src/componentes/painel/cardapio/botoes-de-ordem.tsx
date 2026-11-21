'use client';

import { useEffect, useRef } from 'react';

import { BotaoLinha } from './botao-linha';
import { Seta } from './seta';

interface PropriedadesBotoesDeOrdem {
  /** Nome do item, para o leitor de tela dizer "Subir Lanches". */
  readonly nome: string;
  /** Posição na lista, começando em 1, e o total de itens. */
  readonly posicao: number;
  readonly total: number;
  /** Outra ação está em andamento. */
  readonly ocupado: boolean;
  /** Presente quando este item acabou de ser movido, para o foco voltar ao botão usado. */
  readonly movida?: { readonly deslocamento: -1 | 1 };
  readonly aoMover: (deslocamento: -1 | 1) => void;
}

/** Subir e descer um item da lista uma posição; na ponta, o botão fica travado. */
export function BotoesDeOrdem({ nome, posicao, total, ocupado, movida, aoMover }: PropriedadesBotoesDeOrdem) {
  const botaoSubir = useRef<HTMLButtonElement>(null);
  const botaoDescer = useRef<HTMLButtonElement>(null);

  // Mover o item no DOM tira o foco do botão no navegador: ele volta depois da mudança.
  useEffect(() => {
    if (movida) {
      (movida.deslocamento === -1 ? botaoSubir : botaoDescer).current!.focus();
    }
  }, [movida]);

  return (
    <>
      <BotaoLinha
        ref={botaoSubir}
        travado={ocupado || posicao === 1}
        aria-label={`Subir ${nome}`}
        onClick={() => aoMover(-1)}
        className="w-11 px-0!"
      >
        <Seta sentido="cima" />
      </BotaoLinha>
      <BotaoLinha
        ref={botaoDescer}
        travado={ocupado || posicao === total}
        aria-label={`Descer ${nome}`}
        onClick={() => aoMover(1)}
        className="w-11 px-0!"
      >
        <Seta sentido="baixo" />
      </BotaoLinha>
    </>
  );
}
