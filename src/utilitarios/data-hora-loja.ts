import { DIAS_SEMANA, FUSO_HORARIO_PADRAO } from '@/contratos';

import { NOMES_DIAS } from './horario';

/*
 * Data e hora no fuso da loja (`FUSO_HORARIO_PADRAO`), para o próximo horário de abertura do
 * RF20 e a previsão do RF17 (ARQUITETURA-FRONTEND.md, seção 3.8). Só formata o instante que a
 * API devolve: quem calcula horário e disponibilidade é o servidor.
 */

const PARTES_NO_FUSO = new Intl.DateTimeFormat(undefined, {
  timeZone: FUSO_HORARIO_PADRAO,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const UM_DIA_EM_MS = 86_400_000;

interface InstanteNoFuso {
  /** Meia-noite UTC do dia do calendário da loja, para contar dias e achar o dia da semana. */
  readonly dia: number;
  readonly hora: string;
}

function noFuso(instante: Date): InstanteNoFuso {
  const partes = new Map(PARTES_NO_FUSO.formatToParts(instante).map(({ type, value }) => [type, Number(value)]));
  const doisDigitos = (tipo: Intl.DateTimeFormatPartTypes) => String(partes.get(tipo)).padStart(2, '0');
  return {
    dia: Date.UTC(Number(partes.get('year')), Number(partes.get('month')) - 1, Number(partes.get('day'))),
    hora: `${doisDigitos('hour')}:${doisDigitos('minute')}`,
  };
}

/** A hora no fuso da loja, como "18:00". */
export function horaNaLoja(instanteIso: string): string {
  return noFuso(new Date(instanteIso)).hora;
}

/** "hoje", "amanhã" ou o dia da semana ("sexta"), contados no calendário da loja. */
function diaPorExtenso(dia: number, hoje: number): string {
  const diasAFrente = (dia - hoje) / UM_DIA_EM_MS;
  if (diasAFrente === 0) return 'hoje';
  if (diasAFrente === 1) return 'amanhã';
  return NOMES_DIAS[DIAS_SEMANA[new Date(dia).getUTCDay()]].toLowerCase();
}

/** O próximo horário de abertura (RF20), como "Abre hoje às 18:00" ou "Abre sexta às 18:00". */
export function quandoAbre(proximaAberturaEm: string, agora: Date): string {
  const abertura = noFuso(new Date(proximaAberturaEm));
  return `Abre ${diaPorExtenso(abertura.dia, noFuso(agora).dia)} às ${abertura.hora}`;
}

/** Meia-noite UTC do dia do calendário da loja, como "20/11/2026". */
function diaFormatado(dia: number): string {
  const [ano, mes, dd] = new Date(dia).toISOString().slice(0, 10).split('-');
  return `${dd}/${mes}/${ano}`;
}

/** A data no fuso da loja, como "20/11/2026". */
export function dataNaLoja(instanteIso: string): string {
  return diaFormatado(noFuso(new Date(instanteIso)).dia);
}

/** A data e a hora no fuso da loja, como "20/11/2026 às 14:30". */
export function dataEHoraNaLoja(instanteIso: string): string {
  const { dia, hora } = noFuso(new Date(instanteIso));
  return `${diaFormatado(dia)} às ${hora}`;
}
