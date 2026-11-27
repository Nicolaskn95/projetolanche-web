import { FUSO_HORARIO_PADRAO } from '@/contratos';

/*
 * A data de hoje no fuso da loja (`FUSO_HORARIO_PADRAO`), como `AAAA-MM-DD`, o formato do período
 * da contagem de entregas (RF28, E4-4 a). O instante vem por parâmetro para os testes fixarem o relógio.
 */

const PARTES_DA_DATA = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO_HORARIO_PADRAO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function dataDeHoje(agora: Date): string {
  const partes = new Map(PARTES_DA_DATA.formatToParts(agora).map(({ type, value }) => [type, value]));
  return `${partes.get('year')}-${partes.get('month')}-${partes.get('day')}`;
}
