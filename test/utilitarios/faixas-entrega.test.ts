import { describe, expect, it } from 'vitest';

import {
  faixaDaLinha,
  faixasDaPrevia,
  kmEmMetros,
  metrosEmKm,
  previaDoRaio,
  resumoDaAlteracao,
  rotuloDaFaixa,
  zoomParaRaio,
} from '@/utilitarios/faixas-entrega';

const f = (km: number, taxa: number) => ({ tetoMetros: km * 1000, taxa });
const tresFaixas = [f(2, 300), f(5, 500), f(8, 800)];

describe('previaDoRaio', () => {
  it('reduzir para dentro de uma faixa: mantém as de teto menor, ajusta a primeira acima e remove as seguintes', () => {
    const previa = previaDoRaio(tresFaixas, 3000);

    expect(previa.map((item) => item.situacao)).toEqual(['intacta', 'ajustada', 'removida']);
    expect(previa[1]?.final).toEqual({ tetoMetros: 3000, taxa: 500 });
    expect(previa[2]?.final).toBeNull();
    expect(faixasDaPrevia(previa)).toEqual([f(2, 300), { tetoMetros: 3000, taxa: 500 }]);
  });

  it('reduzir exatamente para um teto: a faixa fica intacta e as seguintes saem', () => {
    const previa = previaDoRaio(tresFaixas, 5000);

    expect(previa.map((item) => item.situacao)).toEqual(['intacta', 'intacta', 'removida']);
    expect(faixasDaPrevia(previa)).toEqual([f(2, 300), f(5, 500)]);
  });

  it('reduzir abaixo da primeira faixa: ela vira o raio todo e a lista nunca fica vazia', () => {
    const previa = previaDoRaio(tresFaixas, 1000);

    expect(previa.map((item) => item.situacao)).toEqual(['ajustada', 'removida', 'removida']);
    expect(faixasDaPrevia(previa)).toEqual([{ tetoMetros: 1000, taxa: 300 }]);
  });

  it('aumentar estende o teto da última, mantendo o valor', () => {
    const previa = previaDoRaio(tresFaixas, 12000);

    expect(previa.map((item) => item.situacao)).toEqual(['intacta', 'intacta', 'ajustada']);
    expect(faixasDaPrevia(previa)).toEqual([f(2, 300), f(5, 500), { tetoMetros: 12000, taxa: 800 }]);
  });

  it('o raio de hoje, ou voltar a ele, devolve a lista original', () => {
    const previa = previaDoRaio(tresFaixas, 8000);

    expect(previa.every((item) => item.situacao === 'intacta')).toBe(true);
    expect(faixasDaPrevia(previa)).toEqual(tresFaixas);
  });

  it('sem faixas não há o que mostrar', () => {
    expect(previaDoRaio([], 3000)).toEqual([]);
  });
});

describe('resumoDaAlteracao', () => {
  it('conta mantidas, ajustada com o novo raio e removida', () => {
    const quatro = [f(2, 300), f(4, 400), f(8, 800), f(10, 900)];
    const finais = faixasDaPrevia(previaDoRaio(quatro, 6000));

    expect(resumoDaAlteracao(quatro, finais)).toBe('2 faixas mantidas, 1 ajustada para 6 km, 1 removida');
  });

  it('usa o singular e o plural e fala de faixa acrescentada', () => {
    expect(resumoDaAlteracao([f(2, 300), f(5, 500), f(8, 800)], [f(2, 300), f(5, 500), f(8, 800), f(9, 900)])).toBe(
      '3 faixas mantidas, 1 adicionada',
    );
    expect(resumoDaAlteracao([f(2, 300), f(5, 500), f(8, 800)], [f(2, 300)])).toBe('1 faixa mantida, 2 removidas');
  });

  it('valor mudado sem mudar o teto é ajustada, sem "para"; vários ajustes, sem "para"', () => {
    expect(resumoDaAlteracao([f(2, 300)], [f(2, 350)])).toBe('1 ajustada');
    expect(resumoDaAlteracao([f(2, 300), f(5, 500)], [f(3, 300), f(6, 500)])).toBe('2 ajustadas');
  });

  it('sem mudança, não há resumo', () => {
    expect(resumoDaAlteracao(tresFaixas, tresFaixas)).toBe('');
  });
});

describe('quilômetros', () => {
  it('lê km com uma casa decimal, com vírgula ou ponto', () => {
    expect(kmEmMetros('2')).toBe(2000);
    expect(kmEmMetros('2,5')).toBe(2500);
    expect(kmEmMetros(' 0.1 ')).toBe(100);
    expect(kmEmMetros('50')).toBe(50000);
  });

  it('recusa o que o contrato recusa: zero, duas casas, acima de 50 km, letras', () => {
    for (const texto of ['', '0', '0,0', '2,55', '50,1', '51', 'abc', '-1', '2,']) {
      expect(kmEmMetros(texto)).toBeUndefined();
    }
  });

  it('mostra km sem casa decimal quando é inteiro', () => {
    expect(metrosEmKm(2000)).toBe('2');
    expect(metrosEmKm(2500)).toBe('2,5');
    expect(metrosEmKm(100)).toBe('0,1');
  });
});

describe('rotuloDaFaixa', () => {
  it('a primeira é "Até X km" e as outras começam acima do teto anterior (teto inclusivo)', () => {
    expect(rotuloDaFaixa(tresFaixas, 0)).toBe('Até 2 km');
    expect(rotuloDaFaixa(tresFaixas, 1)).toBe('Acima de 2 km até 5 km');
  });
});

describe('faixaDaLinha', () => {
  it('vira faixa só com o teto e o valor válidos', () => {
    expect(faixaDaLinha({ teto: '2,5', taxa: '4,50' })).toEqual({ tetoMetros: 2500, taxa: 450 });
    expect(faixaDaLinha({ teto: 'abc', taxa: '4,50' })).toBeUndefined();
    expect(faixaDaLinha({ teto: '2', taxa: '' })).toBeUndefined();
    expect(faixaDaLinha({ teto: '', taxa: '' })).toBeUndefined();
  });
});

describe('zoomParaRaio', () => {
  it('cabe o círculo no mapa: zoom 14 para 1 km, 11 para 5 km, e a latitude pesa', () => {
    expect(zoomParaRaio(1000, 0)).toBe(14);
    expect(zoomParaRaio(5000, -23.5)).toBe(11);
    expect(zoomParaRaio(1000, 60)).toBe(13);
  });

  it('quanto maior o raio, menor o zoom, e sempre dentro dos limites do mapa', () => {
    expect(zoomParaRaio(1000, -23.5)).toBeGreaterThan(zoomParaRaio(10000, -23.5));
    expect(zoomParaRaio(100, -23.5)).toBe(17);
    expect(zoomParaRaio(50000, -23.5)).toBeGreaterThanOrEqual(3);
  });
});
