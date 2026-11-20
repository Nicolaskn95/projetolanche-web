import { describe, expect, it } from 'vitest';

import { entradaDasRegras, textosDasRegras } from '@/utilitarios/regras-pedido';

describe('regras de pedido no formulário', () => {
  it('mostra o mínimo em reais e os tempos em minutos, com o tempo não informado em branco', () => {
    expect(
      textosDasRegras({ pedidoMinimo: 2050, tempoEstimadoEntregaMinutos: 45, tempoEstimadoRetiradaMinutos: null }),
    ).toEqual({ pedidoMinimo: '20,50', tempoEstimadoEntregaMinutos: '45', tempoEstimadoRetiradaMinutos: '' });
  });

  it('monta a entrada em centavos, com o tempo em branco como nulo', () => {
    expect(
      entradaDasRegras({ pedidoMinimo: '30,5', tempoEstimadoEntregaMinutos: '', tempoEstimadoRetiradaMinutos: '20' }),
    ).toEqual({ pedidoMinimo: 3050, tempoEstimadoEntregaMinutos: null, tempoEstimadoRetiradaMinutos: 20 });
  });

  it('mínimo em branco é zero', () => {
    expect(
      entradaDasRegras({ pedidoMinimo: '', tempoEstimadoEntregaMinutos: '1', tempoEstimadoRetiradaMinutos: '240' }),
    ).toEqual({ pedidoMinimo: 0, tempoEstimadoEntregaMinutos: 1, tempoEstimadoRetiradaMinutos: 240 });
  });
});
