import { describe, expect, it } from 'vitest';

import { avisoDoEstorno, comEstornoAtual, orientacaoDoEstorno, rotuloDoEstorno } from '@/utilitarios/estornos-pix';

import { pedidoPainelComEstorno, pedidoPainelNovo, pedidoPainelPixPago } from '../apoio/pedidos';

const outro = { ...pedidoPainelComEstorno('estorno_pendente'), id: '65f1a2b3c4d5e6f708193c77', numero: 30 };

describe('comEstornoAtual', () => {
  it('pedido recusado ou cancelado com estorno novo entra no topo da lista', () => {
    const lista = { pedidos: [outro] };
    const novo = pedidoPainelComEstorno('estorno_pendente', 'cancelado');

    expect(comEstornoAtual(lista, novo).pedidos).toEqual([novo, outro]);
  });

  it('pedido que já está na lista é trocado no mesmo lugar, pelo id', () => {
    const pendente = pedidoPainelComEstorno('estorno_pendente');
    const lista = { pedidos: [outro, pendente] };
    const estornado = pedidoPainelComEstorno('estornado');

    expect(comEstornoAtual(lista, estornado).pedidos).toEqual([outro, estornado]);
  });

  it.each([
    ['pedido sem PIX', { ...pedidoPainelNovo, status: 'recusado' as const }],
    ['PIX expirado', { ...pedidoPainelComEstorno('estornado'), pagamento: { ...pedidoPainelPixPago.pagamento, pix: { provedor: 'mercado_pago' as const, situacao: 'expirado' as const } } }],
    ['PIX cancelado', { ...pedidoPainelComEstorno('estornado'), pagamento: { ...pedidoPainelPixPago.pagamento, pix: { provedor: 'mercado_pago' as const, situacao: 'cancelado' as const } } }],
    ['pedido ainda nas colunas', { ...pedidoPainelPixPago }],
  ])('%s não mexe na lista', (_nome, pedido) => {
    const lista = { pedidos: [outro] };

    expect(comEstornoAtual(lista, pedido)).toBe(lista);
  });
});

describe('avisoDoEstorno', () => {
  it('estorno concluído avisa com o número do pedido', () => {
    expect(avisoDoEstorno(pedidoPainelComEstorno('estornado'))).toBe('Estorno do pedido #21 concluído.');
  });

  it('estorno que falhou manda devolver pela conta do Mercado Pago', () => {
    expect(avisoDoEstorno(pedidoPainelComEstorno('estorno_falhou', 'cancelado'))).toBe(
      'Estorno do pedido #21 não realizado: devolva o valor pela sua conta no Mercado Pago.',
    );
  });

  it('estorno pendente e pedido fora da lista de estornos não geram aviso', () => {
    expect(avisoDoEstorno(pedidoPainelComEstorno('estorno_pendente'))).toBeNull();
    expect(avisoDoEstorno(pedidoPainelPixPago)).toBeNull();
  });
});

describe('orientacaoDoEstorno', () => {
  it('só o estorno que falhou tem orientação', () => {
    expect(orientacaoDoEstorno(pedidoPainelComEstorno('estorno_falhou'))).toBe(
      'Devolva o valor pela sua conta no Mercado Pago.',
    );
    expect(orientacaoDoEstorno(pedidoPainelComEstorno('estornado'))).toBeNull();
    expect(orientacaoDoEstorno(pedidoPainelComEstorno('estorno_pendente'))).toBeNull();
  });
});

describe('rotuloDoEstorno', () => {
  it('diz a situação do estorno e fica vazio para pedido sem estorno', () => {
    expect(rotuloDoEstorno(pedidoPainelComEstorno('estorno_pendente'))).toBe('Estorno solicitado');
    expect(rotuloDoEstorno(pedidoPainelComEstorno('estornado'))).toBe('Estornado');
    expect(rotuloDoEstorno(pedidoPainelComEstorno('estorno_falhou'))).toBe('Estorno não realizado');
    expect(rotuloDoEstorno(pedidoPainelNovo)).toBe('');
  });
});
