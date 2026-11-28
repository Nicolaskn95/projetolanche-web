/** "05/11" a partir de `2026-11-05`, sem passar por `Date`, que mudaria o dia pelo fuso do navegador. */
export function rotuloDoDia(dia: string): string {
  const [, mes, diaDoMes] = dia.split('-');
  return `${diaDoMes}/${mes}`;
}
