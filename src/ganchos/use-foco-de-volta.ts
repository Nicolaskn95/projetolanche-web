'use client';

import { useRef } from 'react';

/**
 * O foco volta ao botão que abriu um modo (renomear, editar, excluir) quando a tela volta a
 * mostrá-lo. `marcar` diz qual botão; o `ref` dele põe o foco assim que o botão aparece.
 * `aoMontar` já deixa um botão marcado, para quando o item reaparece em outra lista.
 */
export function useFocoDeVolta<B extends string>(aoMontar: B | null = null) {
  const pendente = useRef(aoMontar);

  function marcar(botao: B) {
    pendente.current = botao;
  }

  function refDeVolta(botao: B) {
    return (elemento: HTMLElement | null) => {
      if (elemento && pendente.current === botao) {
        pendente.current = null;
        elemento.focus();
      }
    };
  }

  return { marcar, refDeVolta };
}
