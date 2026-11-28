import { describe, expect, it } from 'vitest';

import { comPlanoSalvo, entradaDoPlano, textosDoPlano } from '@/utilitarios/planos';

import { planoBasico, planoCompleto } from '../apoio/planos';

describe('planos', () => {
  it('textosDoPlano: sem plano os campos vêm vazios; com plano, o valor vai em reais', () => {
    expect(textosDoPlano(undefined)).toEqual({ nome: '', valorMensal: '' });
    expect(textosDoPlano(planoBasico)).toEqual({ nome: 'Básico', valorMensal: '49,90' });
  });

  it('entradaDoPlano: reais viram centavos ("49,90" vira 4990) e vazio vira zero', () => {
    expect(entradaDoPlano({ nome: 'Básico', valorMensal: '49,90' })).toEqual({ nome: 'Básico', valorMensal: 4990 });
    expect(entradaDoPlano({ nome: 'X', valorMensal: '' })).toEqual({ nome: 'X', valorMensal: 0 });
  });

  it('comPlanoSalvo: troca o plano no lugar ou acrescenta o novo no fim', () => {
    const editado = { ...planoBasico, nome: 'Novo' };
    expect(comPlanoSalvo({ planos: [planoBasico, planoCompleto] }, editado)).toEqual({ planos: [editado, planoCompleto] });
    expect(comPlanoSalvo({ planos: [planoBasico] }, planoCompleto)).toEqual({ planos: [planoBasico, planoCompleto] });
  });
});
