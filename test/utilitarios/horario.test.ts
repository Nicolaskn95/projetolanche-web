import { describe, expect, it } from 'vitest';

import { DIAS_SEMANA, type HorariosSemana } from '@/contratos';
import {
  atravessaMeiaNoite,
  camposDosHorarios,
  chaveFaixa,
  comPreposicao,
  diaSeguinte,
  NOMES_DIAS,
  semanaFechada,
} from '@/utilitarios/horario';

describe('atravessaMeiaNoite', () => {
  it('fechamento antes da abertura fecha no dia seguinte', () => {
    expect(atravessaMeiaNoite({ abertura: '18:00', fechamento: '02:00' })).toBe(true);
    expect(atravessaMeiaNoite({ abertura: '12:00', fechamento: '00:00' })).toBe(true);
  });

  it.each([
    { abertura: '11:00', fechamento: '14:00' },
    { abertura: '18:00', fechamento: '18:00' },
    { abertura: '00:00', fechamento: '12:00' },
    { abertura: '18:00', fechamento: '' },
    { abertura: '', fechamento: '02:00' },
  ])('não atravessa: $abertura a $fechamento', (faixa) => {
    expect(atravessaMeiaNoite(faixa)).toBe(false);
  });
});

describe('NOMES_DIAS', () => {
  it('tem o nome de exibição de cada dia, na ordem do contrato', () => {
    expect(DIAS_SEMANA.map((dia) => NOMES_DIAS[dia])).toEqual([
      'Domingo',
      'Segunda',
      'Terça',
      'Quarta',
      'Quinta',
      'Sexta',
      'Sábado',
    ]);
  });
});

describe('semanaFechada', () => {
  it('tem os sete dias, todos sem faixa', () => {
    expect(semanaFechada()).toEqual({
      domingo: [],
      segunda: [],
      terca: [],
      quarta: [],
      quinta: [],
      sexta: [],
      sabado: [],
    });
  });
});

describe('chaveFaixa e camposDosHorarios', () => {
  it('a chave da faixa é o caminho dela na entrada da rota', () => {
    expect(chaveFaixa('sexta', 0)).toBe('horarios.sexta.0');
  });

  it('lista os campos na ordem da tela: o dia, e de cada faixa ela, a abertura e o fechamento', () => {
    const horarios: HorariosSemana = {
      ...semanaFechada(),
      segunda: [{ abertura: '11:00', fechamento: '14:00' }],
      sexta: [
        { abertura: '11:00', fechamento: '14:00' },
        { abertura: '18:00', fechamento: '02:00' },
      ],
    };
    expect(camposDosHorarios(horarios)).toEqual([
      'horarios.domingo',
      'horarios.segunda',
      'horarios.segunda.0',
      'horarios.segunda.0.abertura',
      'horarios.segunda.0.fechamento',
      'horarios.terca',
      'horarios.quarta',
      'horarios.quinta',
      'horarios.sexta',
      'horarios.sexta.0',
      'horarios.sexta.0.abertura',
      'horarios.sexta.0.fechamento',
      'horarios.sexta.1',
      'horarios.sexta.1.abertura',
      'horarios.sexta.1.fechamento',
      'horarios.sabado',
    ]);
  });
});

describe('diaSeguinte', () => {
  it('é o próximo dia, e depois do sábado vem o domingo', () => {
    expect(DIAS_SEMANA.map(diaSeguinte)).toEqual([
      'segunda',
      'terca',
      'quarta',
      'quinta',
      'sexta',
      'sabado',
      'domingo',
    ]);
  });
});

describe('comPreposicao', () => {
  it('usa "no" para sábado e domingo e "na" para os demais, em minúsculas', () => {
    expect(DIAS_SEMANA.map(comPreposicao)).toEqual([
      'no domingo',
      'na segunda',
      'na terça',
      'na quarta',
      'na quinta',
      'na sexta',
      'no sábado',
    ]);
  });
});
