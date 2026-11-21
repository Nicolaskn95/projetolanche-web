import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TelaAcompanhamento } from '@/componentes/acompanhamento/tela-acompanhamento';
import type { PedidoPublico } from '@/contratos';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';
import { cardapioLancheDoZe, produtoXBurguer } from '../../apoio/cardapio-publico';
import { pedidoCriado, TOKEN_ACOMPANHAMENTO } from '../../apoio/pedidos';

const loja = cardapioLancheDoZe.loja;

const pedidoNoDelivery: PedidoPublico = {
  ...pedidoCriado,
  status: 'confirmado',
  tipo: 'delivery',
  itens: [
    {
      produtoId: produtoXBurguer.id,
      nome: 'X-Burguer',
      precoUnitario: 2000,
      quantidade: 1,
      observacao: 'tirar picles',
      opcoes: [{ grupoId: produtoXBurguer.id, nomeGrupo: 'Pão', opcaoId: produtoXBurguer.id, nome: 'Pão australiano', precoAdicional: 300 }],
      total: 2300,
    },
  ],
  total: 2800,
  // 23:45 UTC é 20:45 em São Paulo.
  previsaoEm: '2026-11-21T23:45:00.000Z',
  podeCancelar: false,
};

const pedidoCancelado: PedidoPublico = { ...pedidoCriado, status: 'cancelado', motivoCancelamento: 'Cancelado pelo cliente.', podeCancelar: false };

function mostrar(pedido: PedidoPublico) {
  return render(<TelaAcompanhamento loja={loja} pedidoInicial={pedido} />);
}

async function confirmarCancelamento() {
  const usuario = userEvent.setup();
  await usuario.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
  await usuario.click(screen.getByRole('button', { name: 'Sim, cancelar' }));
  return usuario;
}

describe('TelaAcompanhamento', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o status, o número, o tipo, a previsão no fuso da loja, os itens e o total (RF17)', () => {
    mostrar(pedidoNoDelivery);

    expect(screen.getByRole('heading', { level: 2, name: 'Confirmado' })).toBeVisible();
    expect(screen.getByText('Pedido #12 para entrega')).toBeVisible();
    expect(screen.getByText('Previsão: 20:45')).toBeVisible();
    const itens = screen.getByRole('region', { name: 'Itens do pedido' });
    expect(within(itens).getByText('1× X-Burguer')).toBeVisible();
    expect(within(itens).getByText('Pão australiano')).toBeVisible();
    expect(within(itens).getByText('Obs.: tirar picles')).toBeVisible();
    expect(within(itens).getByText('R$ 23,00')).toBeVisible();
    expect(within(itens).getByText('R$ 28,00')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Cardápio' })).toHaveAttribute('href', '/lanche-do-ze');
  });

  it('marca o passo atual no caminho do pedido, com o passo do tipo de entrega', () => {
    mostrar(pedidoNoDelivery);

    const caminho = screen.getByRole('list', { name: 'Andamento do pedido' });
    const passos = within(caminho).getAllByRole('listitem');
    expect(passos.map((passo) => passo.textContent)).toEqual(['Novo (feito)', 'Confirmado', 'Em Preparo', 'Saiu para Entrega', 'Concluído']);
    expect(passos[1]).toHaveAttribute('aria-current', 'step');
    expect(passos[0]).not.toHaveAttribute('aria-current');
  });

  it('sem previsão (antes da confirmação), não mostra previsão', () => {
    mostrar(pedidoCriado);

    expect(screen.getByText('Pedido #12 para retirada')).toBeVisible();
    expect(screen.queryByText(/Previsão/)).not.toBeInTheDocument();
  });

  it('recusado ou cancelado mostra o motivo, sem caminho nem previsão (RF26)', () => {
    mostrar({ ...pedidoCancelado, previsaoEm: '2026-11-21T23:45:00.000Z' });

    expect(screen.getByRole('heading', { level: 2, name: 'Cancelado' })).toBeVisible();
    expect(screen.getByText('Cancelado pelo cliente.')).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Andamento do pedido' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Previsão/)).not.toBeInTheDocument();
  });

  it('sem podeCancelar, não há botão de cancelar (RF19)', () => {
    mostrar(pedidoNoDelivery);

    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
  });

  it('pede confirmação antes de cancelar, e "Manter pedido" volta sem chamar a API', async () => {
    const fetchSimulado = simularRespostasApi();
    const usuario = userEvent.setup();
    mostrar(pedidoCriado);

    await usuario.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
    expect(screen.getByText('Cancelar o pedido #12? A loja é avisada e o pedido não é feito.')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Manter pedido' }));

    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeVisible();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('cancela pelo token e mostra o pedido cancelado, sem o botão (RF19)', async () => {
    const fetchSimulado = simularRespostasApi([200, pedidoCancelado]);
    mostrar(pedidoCriado);

    await confirmarCancelamento();

    expect(chamadaFeita(fetchSimulado).url).toContain(`/pedidos/${TOKEN_ACOMPANHAMENTO}/cancelamento`);
    expect(await screen.findByRole('heading', { level: 2, name: 'Cancelado' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Cancelar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('enquanto cancela, os botões ficam travados', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    const fetchPendente = new Promise<Response>((resolver) => {
      responder = resolver;
    });
    vi.stubGlobal('fetch', () => fetchPendente);
    mostrar(pedidoCriado);

    await confirmarCancelamento();

    expect(screen.getByRole('button', { name: 'Cancelando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Manter pedido' })).toBeDisabled();
    responder(new Response(JSON.stringify(pedidoCancelado), { status: 200 }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Cancelado' })).toBeVisible();
  });

  it('TRANSICAO_STATUS_INVALIDA relê o pedido e mostra a mensagem, e o botão some', async () => {
    const mensagem = 'O pedido já foi confirmado pela loja. Para cancelar, fale com a loja.';
    const fetchSimulado = simularRespostasApi([409, respostaErro('TRANSICAO_STATUS_INVALIDA', mensagem)], [200, { ...pedidoNoDelivery, tipo: 'retirada' }]);
    mostrar(pedidoCriado);

    await confirmarCancelamento();

    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem);
    expect(chamadaFeita(fetchSimulado, 1).opcoes.method).toBe('GET');
    expect(screen.getByRole('heading', { level: 2, name: 'Confirmado' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
  });

  it('se a releitura também falha, mantém o pedido e mostra a mensagem da recusa', async () => {
    simularRespostasApi([409, respostaErro('TRANSICAO_STATUS_INVALIDA', 'Já confirmado.')], FALHA_DE_REDE);
    mostrar(pedidoCriado);

    await confirmarCancelamento();

    expect(await screen.findByRole('alert')).toHaveTextContent('Já confirmado.');
    expect(screen.getByRole('heading', { level: 2, name: 'Novo' })).toBeVisible();
  });

  it('falha de conexão mantém o pedido e deixa tentar de novo, sem reler', async () => {
    const fetchSimulado = simularRespostasApi(FALHA_DE_REDE, [200, pedidoCancelado]);
    mostrar(pedidoCriado);

    const usuario = await confirmarCancelamento();

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora. Confira sua conexão e tente de novo.');
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    await usuario.click(screen.getByRole('button', { name: 'Sim, cancelar' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Cancelado' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
