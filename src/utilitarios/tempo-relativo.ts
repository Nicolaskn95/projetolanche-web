const MINUTO_MS = 60_000;

/** O tempo desde `criadoEm` (S4-16): "agora" abaixo de 1 min ou com relógio adiantado, "há N min" até 59, "há N h" depois. */
export function tempoRelativo(criadoEm: string, agora: number): string {
  const minutos = Math.floor((agora - Date.parse(criadoEm)) / MINUTO_MS);
  if (minutos < 1) {
    return 'agora';
  }
  return minutos < 60 ? `há ${minutos} min` : `há ${Math.floor(minutos / 60)} h`;
}
