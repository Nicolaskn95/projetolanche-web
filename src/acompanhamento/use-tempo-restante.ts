'use client';

import { useEffect, useState } from 'react';

import { formatarTempoRestante } from './tempo-restante';

/** Relógio injetável: devolve o instante de agora em milissegundos (testes fixam o tempo). */
export type Relogio = () => number;

/**
 * O tempo que falta até `expiraEm` ("mm:ss"), atualizado a cada segundo; `null` quando o prazo
 * terminou (seção 5.4). Só informa a tela: quem muda o status do pedido é o servidor.
 */
export function useTempoRestante(expiraEm: string, agora: Relogio): string | null {
  const fim = Date.parse(expiraEm);
  const [restante, setRestante] = useState(() => fim - agora());
  useEffect(() => {
    const intervalo = setInterval(() => setRestante(fim - agora()), 1000);
    return () => clearInterval(intervalo);
  }, [fim, agora]);
  return formatarTempoRestante(restante);
}
