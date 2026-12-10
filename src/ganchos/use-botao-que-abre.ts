'use client';

import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

/**
 * O padrão "botão que abre" da barra de cima (S4-10): `aberto`, o id do painel para `aria-controls`,
 * Esc fecha e devolve o foco ao botão, e clicar ou focar fora fecha (assim só um fica aberto por vez).
 */
export function useBotaoQueAbre() {
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) {
      return;
    }
    const fora = (evento: Event) => !(raiz.current as HTMLElement).contains(evento.target as Node) && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('focusin', fora);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('focusin', fora);
    };
  }, [aberto]);

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.key === 'Escape' && aberto) {
      setAberto(false);
      (botao.current as HTMLButtonElement).focus();
    }
  }

  return { aberto, setAberto, idPainel, raiz, botao, aoTeclar };
}
