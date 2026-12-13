'use client';

import { useEffect, useEffectEvent } from 'react';

const DURACAO_MS = 4000;

interface PropriedadesAvisoFlutuante {
  /** Um objeto novo a cada aviso recomeça a contagem; `null`, nada na tela. */
  readonly aviso: object | null;
  readonly texto: string;
  readonly aoTerminar: () => void;
}

/** Confirmação curta no pé da tela, que some sozinha. O leitor de tela a anuncia sem tirar o foco de onde está. */
export function AvisoFlutuante({ aviso, texto, aoTerminar }: PropriedadesAvisoFlutuante) {
  const terminar = useEffectEvent(aoTerminar);
  useEffect(() => {
    if (aviso === null) {
      return undefined;
    }
    const espera = setTimeout(() => terminar(), DURACAO_MS);
    return () => clearTimeout(espera);
  }, [aviso]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-30 flex justify-center">
      {aviso !== null && <p className="surgir-do-pe rounded-full bg-texto px-6 py-3 text-base font-semibold text-fundo shadow-lg">{texto}</p>}
    </div>
  );
}
