import { type Context, useContext } from 'react';

/** Lê um contexto que só existe dentro do seu provedor; fora dele, diz qual provedor falta. */
export function useContextoObrigatorio<T>(
  contexto: Context<T | null>,
  nomeGancho: string,
  provedor: string,
): T {
  const valor = useContext(contexto);
  if (valor === null) {
    throw new Error(`${nomeGancho} precisa estar dentro de ${provedor}.`);
  }
  return valor;
}
