import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  comCupomSalvo,
  entradaDoCupom,
  rotuloDoDesconto,
  rotuloDoLimite,
  rotuloDoMinimo,
  rotuloDaValidade,
  semCupom,
  textosDoCupom,
} from '@/utilitarios/cupons';
import { salvarCupomEntradaSchema } from '@/contratos';

import { cupomBemvindo, cupomFrete } from '../apoio/cupons';

describe('entradaDoCupom', () => {
  const campos = {
    codigo: 'bemvindo',
    'desconto.valor': '5,50',
    validoAte: '2026-11-30',
    subtotalMinimo: '30',
    limiteUsos: '10',
    umUsoPorCliente: 'on',
  };

  it('converte reais em centavos e monta o desconto de valor fixo', () => {
    expect(entradaDoCupom(campos)).toEqual({
      codigo: 'bemvindo',
      desconto: { tipo: 'valor_fixo', valor: 550 },
      validoAte: '2026-11-30',
      subtotalMinimo: 3000,
      limiteUsos: 10,
      umUsoPorCliente: true,
    });
  });

  it('validade e limite vazios vão como null, mínimo vazio como zero e a caixa desmarcada como false', () => {
    const entrada = entradaDoCupom({
      codigo: 'FRETE2',
      'desconto.valor': '2,5',
      validoAte: '',
      subtotalMinimo: '',
      limiteUsos: '',
    });

    expect(entrada).toEqual({
      codigo: 'FRETE2',
      desconto: { tipo: 'valor_fixo', valor: 250 },
      validoAte: null,
      subtotalMinimo: 0,
      limiteUsos: null,
      umUsoPorCliente: false,
    });
    expect(salvarCupomEntradaSchema.safeParse(entrada).success).toBe(true);
  });

  it('valor em branco vira zero, que o contrato recusa com a mensagem do campo', () => {
    const resultado = salvarCupomEntradaSchema.safeParse(
      entradaDoCupom({ ...campos, 'desconto.valor': '' }),
    );

    expect(resultado.error?.issues[0]).toMatchObject({
      path: ['desconto', 'valor'],
      message: 'Informe o valor do desconto.',
    });
  });
});

describe('textosDoCupom', () => {
  it('sem cupom, os campos começam vazios', () => {
    expect(textosDoCupom(undefined)).toEqual({
      codigo: '',
      valor: '',
      validoAte: '',
      subtotalMinimo: '',
      limiteUsos: '',
    });
  });

  it('com cupom, mostra cada campo como o lojista o digita', () => {
    expect(textosDoCupom(cupomBemvindo)).toEqual({
      codigo: 'BEMVINDO',
      valor: '5,00',
      validoAte: '2026-11-30',
      subtotalMinimo: '30,00',
      limiteUsos: '10',
    });
    expect(textosDoCupom(cupomFrete)).toMatchObject({ validoAte: '', subtotalMinimo: '', limiteUsos: '' });
  });
});

describe('rótulos do cupom', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('o desconto de valor fixo aparece em reais', () => {
    expect(rotuloDoDesconto(cupomBemvindo)).toBe('R$\u00a05,00');
  });

  it('a validade é a data civil, em qualquer fuso do processo', () => {
    for (const fuso of ['America/Sao_Paulo', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
      vi.stubEnv('TZ', fuso);
      expect(rotuloDaValidade('2026-11-30')).toBe('Até 30/11/2026');
    }
    expect(rotuloDaValidade(null)).toBe('Sem validade');
  });

  it('o subtotal mínimo zero é "Sem mínimo"', () => {
    expect(rotuloDoMinimo(3000)).toBe('R$\u00a030,00');
    expect(rotuloDoMinimo(0)).toBe('Sem mínimo');
  });

  it('o limite mostra os usos reservados sobre o total', () => {
    expect(rotuloDoLimite(cupomBemvindo)).toBe('3 de 10 usos');
    expect(rotuloDoLimite(cupomFrete)).toBe('Sem limite');
  });
});

describe('lista de cupons', () => {
  const lista = { cupons: [cupomBemvindo, cupomFrete] };

  it('o cupom salvo troca o que tem o mesmo id ou entra no fim', () => {
    const editado = { ...cupomBemvindo, ativo: false };
    expect(comCupomSalvo(lista, editado).cupons).toEqual([editado, cupomFrete]);
    expect(comCupomSalvo({ cupons: [cupomBemvindo] }, cupomFrete).cupons).toEqual([cupomBemvindo, cupomFrete]);
  });

  it('sem o cupom excluído', () => {
    expect(semCupom(lista, cupomBemvindo.id).cupons).toEqual([cupomFrete]);
  });
});
