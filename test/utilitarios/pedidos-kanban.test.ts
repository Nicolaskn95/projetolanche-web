import { describe, expect, it } from 'vitest';

import type { PedidoPainel } from '@/contratos';
import {
  colunasDoKanban,
  comPedidoAtual,
  entradaDoAvanco,
  exigeEscolhaDeEntregador,
  pagamentoParaLer,
  ruaDoEndereco,
} from '@/utilitarios/pedidos-kanban';

import { pedidoPainelConcluido, pedidoPainelEmPreparo, pedidoPainelNovo, pedidoPainelPixPago } from '../apoio/pedidos';

function noStatus(status: PedidoPainel['status'], numero: number): PedidoPainel {
  return { ...pedidoPainelNovo, id: `65f1a2b3c4d5e6f70819${String(numero).padStart(4, '0')}`, numero, status };
}

describe('colunasDoKanban', () => {
  it('monta as colunas da seção 5.1, na ordem, com os pedidos de cada uma na ordem recebida', () => {
    const pedidos = [
      noStatus('em_preparo', 1),
      noStatus('novo', 2),
      noStatus('pronto_para_retirada', 3),
      noStatus('saiu_para_entrega', 4),
      noStatus('confirmado', 5),
      noStatus('concluido', 6),
      noStatus('novo', 7),
    ];

    const colunas = colunasDoKanban(pedidos);

    expect(colunas.map((coluna) => [coluna.id, coluna.titulo, coluna.pedidos.map((p) => p.numero)])).toEqual([
      ['novo', 'Novo', [2, 7]],
      ['confirmado', 'Confirmado', [5]],
      ['em_preparo', 'Em Preparo', [1]],
      ['saiu_ou_pronto', 'Saiu / Pronto', [3, 4]],
      ['concluido', 'Concluído', [6]],
    ]);
  });

  it('deixa de fora os pedidos recusados, cancelados e aguardando pagamento', () => {
    const colunas = colunasDoKanban([
      noStatus('recusado', 1),
      noStatus('cancelado', 2),
      noStatus('aguardando_pagamento', 3),
    ]);

    expect(colunas.flatMap((coluna) => coluna.pedidos)).toEqual([]);
  });
});

describe('comPedidoAtual', () => {
  it('troca o pedido de mesmo id pela versão nova, sem mexer na ordem', () => {
    const salvo = { ...pedidoPainelNovo, status: 'confirmado' } as const;

    const lista = comPedidoAtual({ pedidos: [pedidoPainelConcluido, pedidoPainelNovo, pedidoPainelEmPreparo] }, salvo);

    expect(lista.pedidos).toEqual([pedidoPainelConcluido, salvo, pedidoPainelEmPreparo]);
  });

  it('põe no fim um pedido que a lista ainda não tem, como o que acabou de chegar (RF09)', () => {
    const lista = comPedidoAtual({ pedidos: [pedidoPainelConcluido, pedidoPainelEmPreparo] }, pedidoPainelNovo);

    expect(lista.pedidos).toEqual([pedidoPainelConcluido, pedidoPainelEmPreparo, pedidoPainelNovo]);
  });
});

describe('ruaDoEndereco', () => {
  it('junta rua, número e complemento', () => {
    expect(ruaDoEndereco(pedidoPainelEmPreparo.endereco!)).toBe('Avenida Paulista, 1000, Apto 12');
  });

  it('sem complemento, só rua e número', () => {
    expect(ruaDoEndereco({ ...pedidoPainelEmPreparo.endereco!, complemento: null })).toBe('Avenida Paulista, 1000');
  });
});

describe('pagamentoParaLer', () => {
  it('Cartão na entrega, sem troco', () => {
    expect(pagamentoParaLer(pedidoPainelNovo.pagamento)).toEqual({ forma: 'Cartão na entrega', trocoPara: null, troco: null });
  });

  it('Dinheiro sem "troco para" diz que não precisa de troco', () => {
    expect(pagamentoParaLer(pedidoPainelConcluido.pagamento)).toEqual({ forma: 'Dinheiro', trocoPara: null, troco: 'Sem troco' });
  });

  it('Dinheiro com troco diz o troco a levar, o que o servidor calculou (seção 5.3)', () => {
    const { forma, trocoPara, troco } = pagamentoParaLer(pedidoPainelEmPreparo.pagamento);

    expect(forma).toBe('Dinheiro');
    expect(trocoPara?.replace(/\s/gu, ' ')).toBe('Troco para R$ 100,00');
    // O Intl separa "R$" do valor com espaço não separável.
    expect(troco?.replace(/\s/gu, ' ')).toBe('Levar R$ 70,00 de troco');
  });
});

describe('pagamentoParaLer com PIX (RF10)', () => {
  it('PIX aprovado diz que foi pago e por qual provedor, sem troco', () => {
    expect(pagamentoParaLer(pedidoPainelPixPago.pagamento)).toEqual({
      forma: 'PIX pago · Mercado Pago',
      trocoPara: null,
      troco: null,
    });
  });
});

describe('entradaDoAvanco', () => {
  it('o corpo do avanço é o `proximoStatus` das ações', () => {
    expect(entradaDoAvanco(pedidoPainelEmPreparo.acoes)).toEqual({ status: 'saiu_para_entrega' });
  });

  it('sem próximo status, ou com um destino que não é de avanço, não há avanço', () => {
    expect(entradaDoAvanco(pedidoPainelConcluido.acoes)).toBeNull();
    expect(entradaDoAvanco({ ...pedidoPainelNovo.acoes, proximoStatus: 'recusado' })).toBeNull();
  });
});

describe('exigeEscolhaDeEntregador', () => {
  it('exige escolha só no Delivery com próximo status saiu_para_entrega', () => {
    expect(exigeEscolhaDeEntregador(pedidoPainelEmPreparo)).toBe(true);
    expect(
      exigeEscolhaDeEntregador({
        tipo: 'delivery',
        acoes: { ...pedidoPainelNovo.acoes, proximoStatus: 'confirmado' },
      }),
    ).toBe(false);
    expect(
      exigeEscolhaDeEntregador({
        tipo: 'retirada',
        acoes: { ...pedidoPainelEmPreparo.acoes, proximoStatus: 'pronto_para_retirada' },
      }),
    ).toBe(false);
    expect(
      exigeEscolhaDeEntregador({
        tipo: 'retirada',
        acoes: { ...pedidoPainelEmPreparo.acoes, proximoStatus: 'saiu_para_entrega' },
      }),
    ).toBe(false);
    expect(exigeEscolhaDeEntregador(pedidoPainelConcluido)).toBe(false);
  });
});
