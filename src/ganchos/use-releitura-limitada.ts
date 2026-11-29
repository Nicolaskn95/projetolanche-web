'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Enquanto `ativa`, chama `reler` a cada `intervaloMs`, no máximo `tentativas` vezes. Devolve se ainda
 * está relendo: vira `false` quando `ativa` acaba ou as tentativas se esgotam, e só volta a valer
 * depois que `ativa` passa por `false`.
 */
export function useReleituraLimitada(ativa: boolean, reler: () => void, intervaloMs: number, tentativas: number): boolean {
  const [esgotou, setEsgotou] = useState(false);
  const relerAtual = useRef(reler);

  useEffect(() => {
    relerAtual.current = reler;
  });

  useEffect(() => {
    if (!ativa) {
      return;
    }
    let feitas = 0;
    const relogio = setInterval(() => {
      feitas += 1;
      relerAtual.current();
      if (feitas === tentativas) {
        clearInterval(relogio);
        setEsgotou(true);
      }
    }, intervaloMs);
    return () => {
      clearInterval(relogio);
      setEsgotou(false);
    };
  }, [ativa, intervaloMs, tentativas]);

  return ativa && !esgotou;
}
