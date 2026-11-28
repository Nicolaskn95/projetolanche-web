import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaHistoricoCliente } from '@/componentes/painel/clientes/tela-historico-cliente';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { clienteMaria, CURSOR_CLIENTES, historicoMaria } from '../../../apoio/clientes';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Histórico de pedidos de um cliente em /painel/clientes/<clienteId> (RF13). */

function abrirTela(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaHistoricoCliente clienteId={clienteMaria.id} />
      </CascaPainel>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

describe('TelaHistoricoCliente', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o cliente no topo e cada pedido com número, data e hora, status, tipo e total', async () => {
    const fetchSimulado = abrirTela([200, historicoMaria]);

    const lista = await screen.findByRole('list', { name: 'Pedidos do cliente' });

    expect(chamadaFeita(fetchSimulado, 1).url).toMatch(new RegExp(`/api/painel/clientes/${clienteMaria.id}/pedidos$`));
    expect(screen.getByRole('heading', { name: 'Maria Souza' })).toBeInTheDocument();
    expect(screen.getByText('(11) 98765-4321')).toBeInTheDocument();
    const [recente, antigo] = within(lista).getAllByRole('listitem');
    expect(recente).toHaveTextContent('#12');
    expect(recente).toHaveTextContent('21/11/2026 às 00:30');
    expect(recente).toHaveTextContent('Em Preparo');
    expect(recente).toHaveTextContent('Delivery');
    expect(recente).toHaveTextContent(/R\$.45,50/);
    expect(antigo).toHaveTextContent('#9');
    expect(antigo).toHaveTextContent('Concluído');
    expect(antigo).toHaveTextContent('Retirada');
  });

  it('tem link de volta para a lista de clientes', async () => {
    abrirTela([200, historicoMaria]);

    expect(await screen.findByRole('link', { name: 'Voltar para clientes' })).toHaveAttribute('href', '/painel/clientes');
  });

  it('cliente sem pedidos na página mostra o texto de vazio', async () => {
    abrirTela([200, { ...historicoMaria, pedidos: [] }]);

    expect(await screen.findByText('Nenhum pedido deste cliente.')).toBeInTheDocument();
  });

  it('"Carregar mais" acrescenta os pedidos da página seguinte e some com o cursor null', async () => {
    const [primeiro, segundo] = historicoMaria.pedidos;
    const fetchSimulado = abrirTela(
      [200, { ...historicoMaria, pedidos: [primeiro], proximoCursor: CURSOR_CLIENTES }],
      [200, { ...historicoMaria, pedidos: [segundo], proximoCursor: null }],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    expect(await screen.findByText('#9')).toBeInTheDocument();
    expect(screen.getByText('#12')).toBeInTheDocument();
    expect(chamadaFeita(fetchSimulado, 2).url).toMatch(/pedidos\?cursor=cursor-clientes_2$/);
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('CLIENTE_NAO_ENCONTRADO mostra o aviso com link para a lista', async () => {
    abrirTela([404, respostaErro('CLIENTE_NAO_ENCONTRADO', 'Outra mensagem.')]);

    expect(await screen.findByRole('heading', { name: 'Cliente não encontrado.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para clientes' })).toHaveAttribute('href', '/painel/clientes');
    expect(screen.queryByRole('list', { name: 'Pedidos do cliente' })).not.toBeInTheDocument();
  });

  it('cursor recusado (VALIDACAO) relê a primeira página', async () => {
    const [primeiro] = historicoMaria.pedidos;
    const fetchSimulado = abrirTela(
      [200, { ...historicoMaria, pedidos: [primeiro], proximoCursor: CURSOR_CLIENTES }],
      [400, respostaErro('VALIDACAO', 'Página inválida.')],
      [200, historicoMaria],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    expect(await screen.findByText('#9')).toBeInTheDocument();
    expect(chamadaFeita(fetchSimulado, 3).url).toMatch(/pedidos$/);
  });
});
