const UM_SEGUNDO_EM_MS = 1000;

/**
 * O tempo que falta para pagar, "mm:ss" (seção 5.4). Arredonda para cima para não mostrar
 * "00:00" antes da hora; `null` quando o prazo terminou.
 */
export function formatarTempoRestante(restanteEmMs: number): string | null {
  if (restanteEmMs <= 0) {
    return null;
  }
  const segundosTotais = Math.ceil(restanteEmMs / UM_SEGUNDO_EM_MS);
  const minutos = String(Math.floor(segundosTotais / 60)).padStart(2, '0');
  const segundos = String(segundosTotais % 60).padStart(2, '0');
  return `${minutos}:${segundos}`;
}
