import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  comCupomSalvo,
  entradaDoCupom,
  ROTULOS_SITUACAO_CUPOM,
  rotuloDoDesconto,
  rotuloDoLimite,
  rotuloDoMinimo,
  rotuloDaValidade,
  semCupom,
  situacaoDoCupom,
  textosDoCupom,
} from '@/utilitarios/cupons';
import { salvarCupomEntradaSchema } from '@/contratos';

import { cupomBemvindo, cupomFrete, cupomQuinzePorCento } from '../apoio/cupons';

describe('entradaDoCupom', () => {
  const campos = {
    codigo: 'bemvindo',
    'desconto.valor': 'R$ 5,50',
    validoAte: '2026-11-30',
    subtotalMinimo: 'R$ 30,00',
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
      'desconto.valor': 'R$ 2,50',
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

describe('entradaDoCupom percentual', () => {
  const campos = { codigo: 'QUINZE', tipo: 'percentual', 'desconto.valor': '15', validoAte: '', subtotalMinimo: '', limiteUsos: '' };

  it('envia o percentual como está, sem conversão para centavos', () => {
    expect(entradaDoCupom(campos)).toMatchObject({ desconto: { tipo: 'percentual', valor: 15 } });
  });

  it('com vírgula, o número fica fracionário e o contrato recusa com a mensagem do percentual', () => {
    const resultado = salvarCupomEntradaSchema.safeParse(entradaDoCupom({ ...campos, 'desconto.valor': '15,5' }));
    expect(resultado.error?.issues[0].message).toBe('O percentual deve ser um número inteiro.');
  });

  it('em branco ou 101, o contrato recusa com a faixa de 1 a 100', () => {
    for (const valor of ['', '0', '101']) {
      const resultado = salvarCupomEntradaSchema.safeParse(entradaDoCupom({ ...campos, 'desconto.valor': valor }));
      expect(resultado.error?.issues[0].message).toBe('O percentual deve ser de 1 a 100.');
    }
  });
});

describe('textosDoCupom', () => {
  it('sem cupom, os campos começam vazios', () => {
    expect(textosDoCupom(undefined)).toEqual({
      tipo: 'valor_fixo',
      codigo: '',
      valor: '',
      validoAte: '',
      subtotalMinimo: '',
      limiteUsos: '',
    });
  });

  it('com cupom, mostra cada campo como o lojista o digita', () => {
    expect(textosDoCupom(cupomBemvindo)).toEqual({
      tipo: 'valor_fixo',
      codigo: 'BEMVINDO',
      valor: '5,00',
      validoAte: '2026-11-30',
      subtotalMinimo: '30,00',
      limiteUsos: '10',
    });
    expect(textosDoCupom(cupomQuinzePorCento)).toMatchObject({ tipo: 'percentual', valor: '15' });
    expect(textosDoCupom(cupomFrete)).toMatchObject({ validoAte: '', subtotalMinimo: '', limiteUsos: '' });
  });
});

describe('rótulos do cupom', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('o desconto de valor fixo aparece em reais', () => {
    expect(rotuloDoDesconto(cupomBemvindo)).toBe('R$\u00a05,00');
  });

  it('o desconto percentual aparece com o sinal de porcento', () => {
    expect(rotuloDoDesconto(cupomQuinzePorCento)).toBe('15%');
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

describe('situacaoDoCupom', () => {
  it('cupom ativo sem validade ou até o próprio dia de vencimento fica ativo', () => {
    expect(situacaoDoCupom(cupomQuinzePorCento, '2026-12-06')).toBe('ativo');
    expect(situacaoDoCupom(cupomBemvindo, '2026-11-29')).toBe('ativo');
    expect(situacaoDoCupom(cupomBemvindo, '2026-11-30')).toBe('ativo');
  });

  it('cupom ativo com validade anterior a hoje fica vencido', () => {
    expect(situacaoDoCupom(cupomBemvindo, '2026-12-01')).toBe('vencido');
  });

  it('cupom desativado fica inativo mesmo se estiver vencido', () => {
    expect(situacaoDoCupom(cupomFrete, '2026-11-28')).toBe('inativo');
    expect(situacaoDoCupom({ ...cupomBemvindo, ativo: false }, '2026-12-01')).toBe('inativo');
  });

  it('cada situação tem seu rótulo em texto', () => {
    expect(ROTULOS_SITUACAO_CUPOM).toEqual({
      ativo: 'Ativo',
      inativo: 'Inativo',
      vencido: 'Vencido',
    });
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
