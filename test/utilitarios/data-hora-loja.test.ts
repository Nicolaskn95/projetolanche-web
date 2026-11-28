import { describe, expect, it } from 'vitest';

import { dataEHoraNaLoja, dataNaLoja, horaNaLoja, quandoAbre } from '@/utilitarios/data-hora-loja';

/*
 * Instante fixo: sexta-feira, 20/11/2026, 12:00 em São Paulo (15:00 UTC). O fuso é sempre o
 * `FUSO_HORARIO_PADRAO`, não o da máquina que roda o teste.
 */
const SEXTA_MEIO_DIA = new Date('2026-11-20T15:00:00.000Z');

describe('horaNaLoja', () => {
  it('mostra a hora no fuso da loja, com dois dígitos', () => {
    expect(horaNaLoja('2026-11-21T11:05:00.000Z')).toBe('08:05');
  });

  it('meia-noite é 00:00, não 24:00', () => {
    expect(horaNaLoja('2026-11-21T03:00:00.000Z')).toBe('00:00');
  });
});

describe('quandoAbre (RF20)', () => {
  it('no mesmo dia da loja, diz hoje', () => {
    expect(quandoAbre('2026-11-20T21:00:00.000Z', SEXTA_MEIO_DIA)).toBe('Abre hoje às 18:00');
  });

  it('no dia seguinte, diz amanhã', () => {
    expect(quandoAbre('2026-11-21T11:30:00.000Z', SEXTA_MEIO_DIA)).toBe('Abre amanhã às 08:30');
  });

  it('a partir de dois dias, diz o dia da semana', () => {
    expect(quandoAbre('2026-11-22T21:00:00.000Z', SEXTA_MEIO_DIA)).toBe('Abre domingo às 18:00');
    expect(quandoAbre('2026-11-24T21:00:00.000Z', SEXTA_MEIO_DIA)).toBe('Abre terça às 18:00');
  });

  it('uma semana depois, diz o dia da semana, não hoje', () => {
    expect(quandoAbre('2026-11-27T14:00:00.000Z', SEXTA_MEIO_DIA)).toBe('Abre sexta às 11:00');
  });

  it('conta o dia no fuso da loja, não em UTC', () => {
    const sextaNoite = new Date('2026-11-21T01:30:00.000Z');

    expect(quandoAbre('2026-11-21T02:30:00.000Z', sextaNoite)).toBe('Abre hoje às 23:30');
    expect(quandoAbre('2026-11-21T03:00:00.000Z', sextaNoite)).toBe('Abre amanhã às 00:00');
  });
});

describe('dataEHoraNaLoja', () => {
  it('mostra o dia e a hora no fuso da loja, não no da máquina', () => {
    expect(dataEHoraNaLoja('2026-11-20T17:30:00.000Z')).toBe('20/11/2026 às 14:30');
  });

  it('depois das 21h em São Paulo, o dia do calendário da loja ainda é o anterior ao UTC', () => {
    expect(dataEHoraNaLoja('2026-11-21T01:05:00.000Z')).toBe('20/11/2026 às 22:05');
  });
});

describe('dataNaLoja', () => {
  it('mostra o dia no fuso da loja, não o do UTC', () => {
    expect(dataNaLoja('2026-11-21T01:30:00.000Z')).toBe('20/11/2026');
    expect(dataNaLoja('2026-11-21T03:30:00.000Z')).toBe('21/11/2026');
  });
});
