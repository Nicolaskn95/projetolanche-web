import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PedidoPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorSom } from '@/tempo-real/provedor-som';

import {
  chamadaFeita,
  configurarBaseApi,
  FALHA_DE_REDE,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { entregadorJoao, entregadorPedro } from '../../../apoio/entregas';
import { pedidoPainelConcluido, pedidoPainelEmPreparo, pedidoPainelNovo, pedidoPainelPixPago, respostasAuxiliaresDoKanban } from '../../../apoio/pedidos';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Kanban de pedidos em /painel/pedidos (RF09, RF26, seção 5.1). */

async function abrirTela(pedidos: readonly PedidoPainel[], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { pedidos }], ...respostasAuxiliaresDoKanban(), ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <ProvedorSom><TelaPedidos /></ProvedorSom>
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Novo' });
  await screen.findByRole('button', { name: 'Estornos de hoje 0' });
  return fetchSimulado;
}

function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return {
    caminho: new URL(url).pathname,
    metodo: opcoes.method,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
  };
}

const coluna = (nome: string) => screen.getByRole('region', { name: nome });
const cartao = (numero: number) => screen.getByRole('listitem', { name: `Pedido #${numero}` });
const numerosNaColuna = (nome: string) =>
  within(coluna(nome))
    .queryAllByRole('listitem', { name: /^Pedido #/u })
    .map((item) => item.getAttribute('aria-label'));
/** O texto do elemento com espaços comuns no lugar do espaço não separável do Intl. */
const texto = (elemento: HTMLElement) => elemento.textContent?.replace(/\s/gu, ' ');

describe('TelaPedidos: colunas e cartões', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra só as colunas da seção 5.1, na ordem, e deixa de fora recusados e cancelados', async () => {
    const recusado: PedidoPainel = { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c09', numero: 30, status: 'recusado' };
    const cancelado: PedidoPainel = { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c0a', numero: 31, status: 'cancelado' };
    await abrirTela([pedidoPainelConcluido, pedidoPainelNovo, recusado, pedidoPainelEmPreparo, cancelado]);

    expect(screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)).toEqual([
      'Novo',
      'Confirmado',
      'Em Preparo',
      'Saiu / Pronto',
      'Concluído',
    ]);
    expect(numerosNaColuna('Novo')).toEqual(['Pedido #12']);
    expect(numerosNaColuna('Em Preparo')).toEqual(['Pedido #13']);
    // A coluna Concluído mostra o que a rota devolveu (os do dia), sem filtro na tela (E2-3).
    expect(numerosNaColuna('Concluído')).toEqual(['Pedido #9']);
    expect(screen.queryByRole('listitem', { name: 'Pedido #30' })).toBeNull();
    expect(screen.queryByRole('listitem', { name: 'Pedido #31' })).toBeNull();
    expect(within(coluna('Novo')).getByText('1 pedido')).toBeInTheDocument();
    expect(within(coluna('Em Preparo')).getByText('1 pedido')).toBeInTheDocument();
  });

  it('a fileira das colunas fica dentro da área do conteúdo, ao lado da barra lateral (sem esticar até a borda da janela)', async () => {
    await abrirTela([pedidoPainelNovo]);

    const fileira = coluna('Novo').parentElement as HTMLElement;

    expect(fileira.className).not.toMatch(/vw/u);
  });

  it('coluna sem pedido diz que está vazia, com a contagem zero', async () => {
    await abrirTela([pedidoPainelNovo, { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c0b', numero: 14 }]);

    expect(within(coluna('Novo')).getByText('2 pedidos')).toBeInTheDocument();
    expect(within(coluna('Confirmado')).getByText('0 pedidos')).toBeInTheDocument();
    expect(within(coluna('Confirmado')).getByText('Nenhum pedido aqui.')).toBeInTheDocument();
    expect(within(coluna('Novo')).queryByText('Nenhum pedido aqui.')).toBeNull();
  });

  it('o cartão da Retirada mostra o cliente, os itens com opções e observação, a Retirada, o pagamento e o total', async () => {
    await abrirTela([pedidoPainelNovo]);

    const novo = within(cartao(12));
    expect(novo.getByText('Retirada')).toBeInTheDocument();
    expect(novo.queryByText('Delivery')).toBeNull();
    expect(novo.getByText('Ana Souza')).toBeInTheDocument();
    expect(novo.getByText('(11) 98765-4321')).toBeInTheDocument();
    expect(novo.getByText('2× X-Burger')).toBeInTheDocument();
    expect(novo.getByText('Bacon')).toBeInTheDocument();
    expect(novo.getByText('Obs.: Sem picles')).toBeInTheDocument();
    expect(novo.getByText('Retirada na loja')).toBeInTheDocument();
    expect(novo.getByText('Cartão na entrega')).toBeInTheDocument();
    expect(texto(novo.getByText(/^Total/u))).toBe('Total R$ 58,00');
  });

  it('o cartão do Delivery mostra o endereço com referência e o troco a levar', async () => {
    await abrirTela([pedidoPainelEmPreparo]);

    const delivery = within(cartao(13));
    expect(delivery.getByText('Delivery')).toBeInTheDocument();
    expect(delivery.getByText('(11) 3456-7890')).toBeInTheDocument();
    expect(delivery.getByText('Avenida Paulista, 1000, Apto 12')).toBeInTheDocument();
    expect(delivery.getByText('Bela Vista, São Paulo')).toBeInTheDocument();
    expect(delivery.getByText('Ref.: Perto do metrô')).toBeInTheDocument();
    expect(delivery.queryByText('Retirada na loja')).toBeNull();
    expect(delivery.getByText('Dinheiro')).toBeInTheDocument();
    expect(texto(delivery.getByText(/de troco$/u))).toBe('Levar R$ 70,00 de troco');
    expect(texto(delivery.getByText(/^Troco para/u))).toBe('Troco para R$ 100,00');
  });

  it('o cartão mostra a hora do pedido no fuso da loja', async () => {
    await abrirTela([pedidoPainelNovo]);

    expect(within(cartao(12)).getByText('18:00')).toBeInTheDocument();
  });

  it('Delivery sem complemento nem referência, e Dinheiro sem troco', async () => {
    const semExtras: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      endereco: { ...pedidoPainelEmPreparo.endereco!, complemento: null, pontoReferencia: null },
      pagamento: { forma: 'dinheiro', trocoPara: null, troco: null, pix: null },
    };
    await abrirTela([semExtras]);

    const delivery = within(cartao(13));
    expect(delivery.getByText('Avenida Paulista, 1000')).toBeInTheDocument();
    expect(delivery.queryByText(/^Ref\./u)).toBeNull();
    expect(delivery.getByText('Sem troco')).toBeInTheDocument();
    expect(delivery.queryByText(/^Troco para/u)).toBeNull();
  });

  it('mostra só os botões que `acoes` permite: no Novo, recusar e não cancelar (E2-4)', async () => {
    await abrirTela([pedidoPainelNovo, pedidoPainelEmPreparo, pedidoPainelConcluido]);

    const novo = within(cartao(12));
    expect(novo.getByRole('button', { name: 'Marcar como Confirmado' })).toBeInTheDocument();
    expect(novo.getByRole('button', { name: 'Recusar' })).toBeInTheDocument();
    expect(novo.queryByRole('button', { name: 'Cancelar' })).toBeNull();

    const emPreparo = within(cartao(13));
    expect(emPreparo.getByRole('button', { name: 'Marcar como Saiu para Entrega' })).toBeInTheDocument();
    expect(emPreparo.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    expect(emPreparo.queryByRole('button', { name: 'Recusar' })).toBeNull();

    expect(within(cartao(9)).queryAllByRole('button')).toEqual([]);
  });

  it('não mostra avanço para um destino que não é de avanço', async () => {
    await abrirTela([{ ...pedidoPainelNovo, acoes: { ...pedidoPainelNovo.acoes, proximoStatus: 'cancelado' } }]);

    expect(within(cartao(12)).queryByRole('button', { name: /^Marcar como/u })).toBeNull();
  });
});

describe('TelaPedidos: avançar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia o próximo status de `acoes`, move o cartão de coluna, anuncia e põe o foco nele', async () => {
    const confirmado: PedidoPainel = {
      ...pedidoPainelNovo,
      status: 'confirmado',
      acoes: { proximoStatus: 'em_preparo', podeRecusar: false, podeCancelar: true },
    };
    const fetchSimulado = await abrirTela([pedidoPainelNovo], [200, confirmado]);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' }));

    expect(await screen.findByText('Pedido #12 foi para Confirmado.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 5)).toEqual({
      caminho: `/api/painel/pedidos/${pedidoPainelNovo.id}/status`,
      metodo: 'POST',
      corpo: { status: 'confirmado' },
    });
    expect(numerosNaColuna('Novo')).toEqual([]);
    expect(numerosNaColuna('Confirmado')).toEqual(['Pedido #12']);
    // Recebe o foco pelo programa, sem entrar na ordem do Tab.
    expect(cartao(12)).toHaveFocus();
    expect(cartao(12)).toHaveAttribute('tabindex', '-1');
    expect(within(cartao(12)).getByRole('button', { name: 'Marcar como Em Preparo' })).toBeInTheDocument();
  });

  it('TRANSICAO_STATUS_INVALIDA relê a lista e mostra a mensagem da API', async () => {
    const jaConfirmado: PedidoPainel = { ...pedidoPainelNovo, status: 'confirmado' };
    const fetchSimulado = await abrirTela(
      [pedidoPainelNovo],
      [422, respostaErro('TRANSICAO_STATUS_INVALIDA', 'O pedido já está Confirmado.')],
      [200, { pedidos: [jaConfirmado] }],
    );

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('O pedido já está Confirmado.');
    expect(envio(fetchSimulado, 6)).toMatchObject({ caminho: '/api/painel/pedidos', metodo: 'GET' });
    await vi.waitFor(() => expect(numerosNaColuna('Confirmado')).toEqual(['Pedido #12']));
  });

  it('outro erro mostra a mensagem e não relê a lista', async () => {
    const fetchSimulado = await abrirTela([pedidoPainelNovo], FALHA_DE_REDE);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora.');
    expect(fetchSimulado).toHaveBeenCalledTimes(6);
    expect(numerosNaColuna('Novo')).toEqual(['Pedido #12']);
  });

  it('enquanto uma ação termina, os botões dos cartões ficam travados', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    await abrirTela([pedidoPainelNovo, pedidoPainelEmPreparo]);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((resolver) => (responder = resolver))),
    );

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' }));

    const outro = within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' });
    const cancelar = within(cartao(13)).getByRole('button', { name: 'Cancelar' });
    expect(outro).toBeDisabled();
    expect(cancelar).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(cancelar);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    responder(new Response(JSON.stringify({ ...pedidoPainelNovo, status: 'confirmado' }), { status: 200 }));
    await vi.waitFor(() => expect(outro).toBeEnabled());
    expect(cancelar).not.toHaveAttribute('aria-disabled');
  });
});

describe('TelaPedidos: recusar e cancelar com motivo (RF26)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('recusar pede o motivo pelo esquema do contrato antes de enviar', async () => {
    const fetchSimulado = await abrirTela([pedidoPainelNovo]);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #12' }));
    await userEvent.type(dialogo.getByLabelText('Motivo'), '   ');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(dialogo.getByText('Informe o motivo para o cliente.')).toBeInTheDocument();
    expect(dialogo.getByLabelText('Motivo')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(5);
    expect(dialogo.getByLabelText('Motivo')).toHaveAttribute('maxlength', '200');
  });

  it('recusa com o motivo, o cartão sai do Kanban e o foco vai ao título da coluna', async () => {
    const fetchSimulado = await abrirTela(
      [pedidoPainelNovo],
      [200, { ...pedidoPainelNovo, status: 'recusado', acoes: { proximoStatus: null, podeRecusar: false, podeCancelar: false } }],
    );

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #12' }));
    expect(dialogo.getByText('O motivo é enviado ao cliente.')).toBeInTheDocument();
    await userEvent.type(dialogo.getByLabelText('Motivo'), '  Acabou o pão.  ');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(await screen.findByText('Pedido #12 foi recusado.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 5)).toEqual({
      caminho: `/api/painel/pedidos/${pedidoPainelNovo.id}/recusa`,
      metodo: 'POST',
      corpo: { motivo: 'Acabou o pão.' },
    });
    expect(screen.queryByRole('listitem', { name: 'Pedido #12' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Novo' })).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'Novo' })).toHaveAttribute('tabindex', '-1');
  });

  it('cancela um pedido em andamento pela rota de cancelamento', async () => {
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { ...pedidoPainelEmPreparo, status: 'cancelado' }],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Cancelar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Cancelar o pedido #13' }));
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Motoboy não apareceu.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Cancelar pedido' }));

    expect(await screen.findByText('Pedido #13 foi cancelado.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 5)).toEqual({
      caminho: `/api/painel/pedidos/${pedidoPainelEmPreparo.id}/cancelamento`,
      metodo: 'POST',
      corpo: { motivo: 'Motoboy não apareceu.' },
    });
    expect(screen.queryByRole('listitem', { name: 'Pedido #13' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Em Preparo' })).toHaveFocus();
  });

  it('com falha, o diálogo continua aberto com o motivo digitado e a mensagem', async () => {
    await abrirTela([pedidoPainelNovo], FALHA_DE_REDE, FALHA_DE_REDE);
    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' }));
    await screen.findByRole('alert');

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #12' }));
    // Antes do próprio envio, o diálogo não mostra o erro da ação anterior.
    expect(dialogo.queryByRole('alert')).toBeNull();
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Acabou o pão.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(await dialogo.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora.');
    expect(dialogo.getByLabelText('Motivo')).toHaveValue('Acabou o pão.');
    expect(cartao(12)).toBeInTheDocument();
  });

  it('enquanto o motivo é enviado, o botão diz que está recusando', async () => {
    await abrirTela([pedidoPainelNovo]);
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #12' }));
    expect(dialogo.getByRole('button', { name: 'Recusar pedido' })).toBeEnabled();
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Acabou o pão.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(dialogo.getByRole('button', { name: 'Recusando…' })).toBeDisabled();
  });

  it('Voltar fecha o diálogo sem enviar', async () => {
    const fetchSimulado = await abrirTela([pedidoPainelNovo]);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Recusar' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Voltar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(5);
  });
});

describe('TelaPedidos: PIX e estorno (RF10, RF26)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const semAcoes = { proximoStatus: null, podeRecusar: false, podeCancelar: false } as const;

  it('o cartão do PIX pago mostra o selo com o provedor; o de Cartão na entrega continua igual', async () => {
    await abrirTela([pedidoPainelPixPago, { ...pedidoPainelNovo, numero: 22, id: '65f1a2b3c4d5e6f708193c05' }]);

    expect(within(cartao(21)).getByText('PIX pago · Mercado Pago')).toBeInTheDocument();
    expect(within(cartao(22)).getByText('Cartão na entrega')).toBeInTheDocument();
    expect(within(cartao(22)).queryByText(/PIX/u)).toBeNull();
  });

  it('recusar pedido com PIX pago avisa do estorno e, na resposta, diz que o estorno foi solicitado', async () => {
    await abrirTela(
      [pedidoPainelPixPago],
      [
        200,
        {
          ...pedidoPainelPixPago,
          status: 'recusado',
          acoes: semAcoes,
          pagamento: { ...pedidoPainelPixPago.pagamento, pix: { provedor: 'mercado_pago', situacao: 'estorno_pendente' } },
        },
      ],
    );

    await userEvent.click(within(cartao(21)).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #21' }));
    expect(dialogo.getByText('O valor será estornado ao cliente automaticamente.')).toBeInTheDocument();
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Acabou o pão.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(await screen.findByText('Pedido recusado. Estorno solicitado.')).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'Pedido #21' })).toBeNull();
  });

  it('cancelar pedido com PIX pago avisa do estorno e diz "cancelado"', async () => {
    const emPreparo = {
      ...pedidoPainelPixPago,
      status: 'em_preparo',
      acoes: { proximoStatus: 'saiu_para_entrega', podeRecusar: false, podeCancelar: true },
    } as const;
    await abrirTela([emPreparo], [
      200,
      {
        ...emPreparo,
        status: 'cancelado',
        acoes: semAcoes,
        pagamento: { ...emPreparo.pagamento, pix: { provedor: 'mercado_pago', situacao: 'estorno_pendente' } },
      },
    ]);

    await userEvent.click(within(cartao(21)).getByRole('button', { name: 'Cancelar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Cancelar o pedido #21' }));
    expect(dialogo.getByText('O valor será estornado ao cliente automaticamente.')).toBeInTheDocument();
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Motoboy não apareceu.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Cancelar pedido' }));

    expect(await screen.findByText('Pedido cancelado. Estorno solicitado.')).toBeInTheDocument();
  });

  it('pedido sem PIX não fala de estorno, no diálogo nem na resposta', async () => {
    await abrirTela([pedidoPainelNovo], [200, { ...pedidoPainelNovo, status: 'recusado', acoes: semAcoes }]);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #12' }));
    expect(dialogo.queryByText(/estorn/iu)).toBeNull();
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Acabou o pão.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(await screen.findByText('Pedido #12 foi recusado.')).toBeInTheDocument();
    expect(screen.queryByText(/Estorno solicitado/u)).toBeNull();
  });
});

describe('TelaPedidos: carregando e falha', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o carregamento enquanto a lista não chega', async () => {
    simularRespostasApi([200, sessaoLojista]);
    const fetchDaSessao = fetch;
    vi.stubGlobal(
      'fetch',
      vi.fn((...argumentos: Parameters<typeof fetch>) =>
        String(argumentos[0]).endsWith('/api/painel/pedidos') ? new Promise<Response>(() => undefined) : fetchDaSessao(...argumentos),
      ),
    );
    render(
      <ProvedorSessao>
        <CascaPainel>
          <ProvedorSom><TelaPedidos /></ProvedorSom>
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Carregando os pedidos…')).toBeInTheDocument();
  });

  it('se a lista não abre, mostra o aviso com Tentar de novo', async () => {
    simularRespostasApi([200, sessaoLojista], FALHA_DE_REDE, [200, { pedidos: [pedidoPainelNovo] }]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <ProvedorSom><TelaPedidos /></ProvedorSom>
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('listitem', { name: 'Pedido #12' })).toBeInTheDocument();
  });
});

describe('TelaPedidos: despacho com entregador (RF28)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const entregadorMaria = {
    id: 'e1b2c3d4e5f6a7b8c9d0e1f2',
    nome: 'Maria Entrega',
    whatsapp: '11912345678',
    ativo: true,
  };

  const acoesSaiu = { proximoStatus: 'concluido', podeRecusar: false, podeCancelar: true } as const;

  it('Delivery com próximo status saiu_para_entrega lista ativos e "Sem entregador", exige escolha e mostra o nome no cartão', async () => {
    const despachado: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      acoes: acoesSaiu,
      entregador: { id: entregadorJoao.id, nome: entregadorJoao.nome },
    };
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorJoao, entregadorPedro, entregadorMaria] }],
      [200, despachado],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));

    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    const radioJoao = await dialogo.findByRole('radio', { name: /João Motoboy/u });
    expect(dialogo.getAllByRole('radio')).toHaveLength(3);
    expect(dialogo.getByRole('radio', { name: /Maria Entrega/u })).toBeInTheDocument();
    expect(dialogo.getByRole('radio', { name: /Sem entregador/u })).toBeInTheDocument();
    expect(dialogo.queryByText('Pedro Veloz')).toBeNull();
    expect(radioJoao).toHaveFocus();
    expect(radioJoao).not.toBeChecked();

    // Tentar confirmar sem escolher mostra erro local, foca o primeiro rádio e não chama a API.
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha um entregador ou selecione "Sem entregador".');
    expect(radioJoao).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(6);

    await userEvent.click(radioJoao);
    expect(screen.queryByRole('alert')).toBeNull();
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByText('Pedido #13 foi para Saiu para Entrega.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 5)).toEqual({ caminho: '/api/painel/entregadores', metodo: 'GET', corpo: undefined });
    expect(envio(fetchSimulado, 6)).toEqual({
      caminho: `/api/painel/pedidos/${pedidoPainelEmPreparo.id}/status`,
      metodo: 'POST',
      corpo: { status: 'saiu_para_entrega', entregadorId: entregadorJoao.id },
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(numerosNaColuna('Em Preparo')).toEqual([]);
    expect(numerosNaColuna('Saiu / Pronto')).toEqual(['Pedido #13']);
    expect(within(cartao(13)).getByText('Entregador: João Motoboy')).toBeInTheDocument();
    expect(cartao(13)).toHaveFocus();
  });

  it('escolher "Sem entregador" quando há ativos envia entregadorId null e não exibe entregador no cartão', async () => {
    const despachado: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      acoes: acoesSaiu,
      entregador: null,
    };
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorJoao] }],
      [200, despachado],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    await userEvent.click(await dialogo.findByRole('radio', { name: /Sem entregador/u }));
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByText('Pedido #13 foi para Saiu para Entrega.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 6).corpo).toEqual({ status: 'saiu_para_entrega', entregadorId: null });
    expect(numerosNaColuna('Saiu / Pronto')).toEqual(['Pedido #13']);
    expect(within(cartao(13)).queryByText(/^Entregador:/u)).toBeNull();
  });

  it('sem entregador ativo, mostra só "Sem entregador" e o link para /painel/entregadores', async () => {
    const despachado: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      acoes: acoesSaiu,
      entregador: null,
    };
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorPedro] }],
      [200, despachado],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    const semEntregador = await dialogo.findByRole('radio', { name: /Sem entregador/u });
    expect(dialogo.getAllByRole('radio')).toHaveLength(1);
    expect(semEntregador).toBeChecked();
    expect(dialogo.getByRole('link', { name: 'Gerenciar entregadores' })).toHaveAttribute('href', '/painel/entregadores');

    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByText('Pedido #13 foi para Saiu para Entrega.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 6).corpo).toEqual({ status: 'saiu_para_entrega', entregadorId: null });
  });

  it('Retirada com próximo status pronto_para_retirada envia só { status }, sem abrir a escolha', async () => {
    const retiradaEmPreparo: PedidoPainel = {
      ...pedidoPainelNovo,
      status: 'em_preparo',
      acoes: { proximoStatus: 'pronto_para_retirada', podeRecusar: false, podeCancelar: true },
    };
    const prontoRetirada: PedidoPainel = {
      ...retiradaEmPreparo,
      status: 'pronto_para_retirada',
      acoes: acoesSaiu,
    };
    const fetchSimulado = await abrirTela([retiradaEmPreparo], [200, prontoRetirada]);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Pronto para Retirada' }));

    expect(await screen.findByText('Pedido #12 foi para Pronto para Retirada.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envio(fetchSimulado, 5)).toEqual({
      caminho: `/api/painel/pedidos/${pedidoPainelNovo.id}/status`,
      metodo: 'POST',
      corpo: { status: 'pronto_para_retirada' },
    });
    expect(numerosNaColuna('Saiu / Pronto')).toEqual(['Pedido #12']);
  });

  it('ENTREGADOR_INATIVO mostra a mensagem, relê entregadores, desmarca o inativo e mantém a escolha aberta', async () => {
    const despachadoMaria: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      acoes: acoesSaiu,
      entregador: { id: entregadorMaria.id, nome: entregadorMaria.nome },
    };
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorJoao, entregadorMaria] }],
      [422, respostaErro('ENTREGADOR_INATIVO', 'Este entregador está desativado. Escolha outro.')],
      [200, { entregadores: [{ ...entregadorJoao, ativo: false }, entregadorMaria] }],
      [200, despachadoMaria],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    await userEvent.click(await dialogo.findByRole('radio', { name: /João Motoboy/u }));
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este entregador está desativado. Escolha outro.');
    await vi.waitFor(() => expect(dialogo.queryByText('João Motoboy')).toBeNull());
    expect(envio(fetchSimulado, 7)).toEqual({ caminho: '/api/painel/entregadores', metodo: 'GET', corpo: undefined });
    const radioMaria = dialogo.getByRole('radio', { name: /Maria Entrega/u });
    expect(radioMaria).not.toBeChecked();

    // A escolha perdida do entregador inativo obriga selecionar outro antes de reenviar.
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha um entregador ou selecione "Sem entregador".');
    expect(fetchSimulado).toHaveBeenCalledTimes(8);

    await userEvent.click(radioMaria);
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByText('Pedido #13 foi para Saiu para Entrega.')).toBeInTheDocument();
    expect(within(cartao(13)).getByText('Entregador: Maria Entrega')).toBeInTheDocument();
  });

  it('ENTREGADOR_NAO_ENCONTRADO mostra a mensagem, relê entregadores e mantém aberta; Voltar fecha sem deixar alerta no Kanban', async () => {
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorJoao] }],
      [404, respostaErro('ENTREGADOR_NAO_ENCONTRADO', 'Entregador não encontrado.')],
      [200, { entregadores: [] }],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    await userEvent.click(await dialogo.findByRole('radio', { name: /João Motoboy/u }));
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Entregador não encontrado.');
    await vi.waitFor(() => expect(dialogo.queryByText('João Motoboy')).toBeNull());
    expect(envio(fetchSimulado, 7).caminho).toBe('/api/painel/entregadores');
    expect(dialogo.getByRole('link', { name: 'Gerenciar entregadores' })).toHaveAttribute('href', '/painel/entregadores');
    // Depois de perder o entregador escolhido, "Sem entregador" não fica marcado sozinho por engano.
    expect(dialogo.getByRole('radio', { name: /Sem entregador/u })).not.toBeChecked();

    await userEvent.click(dialogo.getByRole('button', { name: 'Voltar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('TRANSICAO_STATUS_INVALIDA no despacho fecha o diálogo, relê os pedidos e mostra o erro no Kanban', async () => {
    const jaSaiu: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      acoes: acoesSaiu,
      entregador: { id: entregadorJoao.id, nome: entregadorJoao.nome },
    };
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorJoao] }],
      [422, respostaErro('TRANSICAO_STATUS_INVALIDA', 'O pedido já está Saiu para Entrega.')],
      [200, { pedidos: [jaSaiu] }],
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    await userEvent.click(await dialogo.findByRole('radio', { name: /João Motoboy/u }));
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('O pedido já está Saiu para Entrega.');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envio(fetchSimulado, 7)).toMatchObject({ caminho: '/api/painel/pedidos', metodo: 'GET' });
    await vi.waitFor(() => expect(numerosNaColuna('Saiu / Pronto')).toEqual(['Pedido #13']));
    expect(within(cartao(13)).getByText('Entregador: João Motoboy')).toBeInTheDocument();
  });

  it('mostra erro e deixa tentar de novo ao falhar a leitura dos entregadores; falha de rede no envio mantém o diálogo aberto sem reler entregadores', async () => {
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      FALHA_DE_REDE,
      [200, { entregadores: [entregadorJoao] }],
      FALHA_DE_REDE,
    );

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora.');

    await userEvent.click(dialogo.getByRole('button', { name: 'Tentar de novo' }));
    await userEvent.click(await dialogo.findByRole('radio', { name: /João Motoboy/u }));
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora.');
    expect(screen.getByRole('dialog', { name: 'Despachar o pedido #13' })).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(8);
  });

  it('mostra carregamento enquanto busca entregadores, fecha ao clicar em Voltar e pode abrir de novo', async () => {
    const fetchSimulado = await abrirTela(
      [pedidoPainelEmPreparo],
      [200, { entregadores: [entregadorJoao] }],
      [200, { entregadores: [entregadorJoao] }],
    );
    let resolver!: (resposta: Response) => void;
    const fetchPendente = vi.fn(() => new Promise<Response>((resolve) => (resolver = resolve)));
    vi.stubGlobal('fetch', fetchPendente);

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    expect(dialogo.getByText('Carregando os entregadores…')).toBeInTheDocument();

    await userEvent.click(dialogo.getByRole('button', { name: 'Voltar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    resolver(new Response(JSON.stringify({ entregadores: [entregadorJoao] }), { status: 200 }));

    // Ao abrir de novo, remonta o diálogo e busca os entregadores novamente.
    vi.stubGlobal('fetch', fetchSimulado);
    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const reaberto = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    expect(await reaberto.findByRole('radio', { name: /João Motoboy/u })).toBeInTheDocument();
  });

  it('RNF10: toque duplo em confirmar envia apenas um avanço e trava o botão enquanto despacha', async () => {
    const despachado: PedidoPainel = {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      acoes: acoesSaiu,
      entregador: { id: entregadorJoao.id, nome: entregadorJoao.nome },
    };
    await abrirTela([pedidoPainelEmPreparo], [200, { entregadores: [entregadorJoao] }]);
    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' }));
    await userEvent.click(await dialogo.findByRole('radio', { name: /João Motoboy/u }));

    let resolver!: (resposta: Response) => void;
    const fetchEnvio = vi.fn(() => new Promise<Response>((resolve) => (resolver = resolve)));
    vi.stubGlobal('fetch', fetchEnvio);

    await userEvent.dblClick(dialogo.getByRole('button', { name: 'Confirmar despacho' }));

    expect(fetchEnvio).toHaveBeenCalledTimes(1);
    expect(dialogo.getByRole('button', { name: 'Despachando…' })).toBeDisabled();

    resolver(new Response(JSON.stringify(despachado), { status: 200 }));
    expect(await screen.findByText('Pedido #13 foi para Saiu para Entrega.')).toBeInTheDocument();
    expect(within(cartao(13)).getByText('Entregador: João Motoboy')).toBeInTheDocument();
  });
});

describe('TelaPedidos: pedido com os dados do cliente excluídos (RNF09)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('cliente null mostra "Dados do cliente excluídos"; Delivery sem endereço não mostra endereço nem "Retirada"', async () => {
    await abrirTela([{ ...pedidoPainelEmPreparo, cliente: null, endereco: null }]);

    const pedido = cartao(13);

    expect(within(pedido).getByText('Dados do cliente excluídos')).toBeInTheDocument();
    expect(within(pedido).queryByText('Bruno Lima')).not.toBeInTheDocument();
    expect(within(pedido).queryByText('Retirada na loja')).not.toBeInTheDocument();
    expect(within(pedido).queryByText(/Bela Vista/u)).not.toBeInTheDocument();
  });

  it('Retirada continua dizendo "Retirada na loja"', async () => {
    await abrirTela([{ ...pedidoPainelNovo, cliente: null }]);

    expect(within(cartao(12)).getByText('Retirada na loja')).toBeInTheDocument();
  });
});
