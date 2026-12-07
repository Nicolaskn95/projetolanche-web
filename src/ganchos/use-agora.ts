'use client';

import { useEffect, useState } from 'react';

/** O instante atual (ms), atualizado a cada `intervaloMs`, para a tela recalcular o que depende da hora sem pedir nada à API. */
export function useAgora(intervaloMs: number): number {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), intervaloMs);
    return () => clearInterval(relogio);
  }, [intervaloMs]);
  return agora;
}
