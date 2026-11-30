import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaClientes } from '@/componentes/painel/clientes/tela-clientes';
import { TelaHistoricoCliente } from '@/componentes/painel/clientes/tela-historico-cliente';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { clienteMaria, historicoMaria, listaClientes } from '../../../apoio/clientes';
import { roteadorSimulado } from '../../../apoio/navegacao';

const estado = vi.hoisted(() => ({ somenteLeitura: false }));
vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('@/componentes/painel/situacao-loja', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('@/componentes/painel/situacao-loja')>()),
  useSomenteLeitura: () => estado.somenteLeitura,
}));

/* Exclusão dos dados do cliente no histórico dele (RNF09; E7-1 a E7-3, F52). */

const TEXTO_CONFIRMACAO =
  'Os dados de Maria Souza serão apagados: nome, WhatsApp, endereços e as observações dos pedidos. Os pedidos continuam no faturamento, sem identificar o cliente. Não dá para desfazer.';

function renderizar(tela: React.ReactElement) {
  render(
    <ProvedorSessao>
      <CascaPainel>{tela}</CascaPainel>
    </ProvedorSessao>,
  );
}

async function abrirConfirmacao(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, historicoMaria], ...respostas);
  renderizar(<TelaHistoricoCliente clienteId={clienteMaria.id} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Excluir dados do cliente' }));
  return fetchSimulado;
}

const confirmar = () => userEvent.click(screen.getByRole('button', { name: 'Excluir dados' }));

describe('exclusão dos dados do cliente', () => {
  beforeEach(() => {
    configurarBaseApi();
    estado.somenteLeitura = false;
    roteadorSimulado.push.mockClear();
  });

  it('o botão abre a confirmação com o texto exato e "Voltar" a fecha sem chamar a API', async () => {
    const fetchSimulado = await abrirConfirmacao();

    expect(screen.getByText(TEXTO_CONFIRMACAO)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(screen.queryByText(TEXTO_CONFIRMACAO)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir dados do cliente' })).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('confirmar chama DELETE no cliente e volta para a lista; toque duplo chama uma vez só', async () => {
    const fetchSimulado = await abrirConfirmacao([204]);

    await userEvent.dblClick(screen.getByRole('button', { name: 'Excluir dados' }));

    await waitFor(() => expect(roteadorSimulado.push).toHaveBeenCalledWith('/painel/clientes'));
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(url).toMatch(new RegExp(`/api/painel/clientes/${clienteMaria.id}$`));
    expect(opcoes.method).toBe('DELETE');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('CLIENTE_COM_PEDIDO_EM_ANDAMENTO mostra a mensagem do servidor e o histórico continua aberto', async () => {
    await abrirConfirmacao([409, respostaErro('CLIENTE_COM_PEDIDO_EM_ANDAMENTO', 'Este cliente tem pedido em andamento.')]);

    await confirmar();

    expect(await screen.findByRole('alert')).toHaveTextContent('Este cliente tem pedido em andamento.');
    expect(roteadorSimulado.push).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Maria Souza' })).toBeInTheDocument();
  });

  it('CLIENTE_NAO_ENCONTRADO volta para a lista, que mostra a mensagem do servidor uma vez só', async () => {
    await abrirConfirmacao([404, respostaErro('CLIENTE_NAO_ENCONTRADO', 'Cliente não encontrado nesta loja.')]);

    await confirmar();
    await waitFor(() => expect(roteadorSimulado.push).toHaveBeenCalledWith('/painel/clientes'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    cleanup();

    simularRespostasApi([200, sessaoLojista], [200, listaClientes]);
    renderizar(<TelaClientes />);
    expect(await screen.findByText('Cliente não encontrado nesta loja.')).toBeInTheDocument();
    cleanup();

    simularRespostasApi([200, sessaoLojista], [200, listaClientes]);
    renderizar(<TelaClientes />);
    await screen.findByRole('list', { name: 'Clientes da loja' });
    expect(screen.queryByText('Cliente não encontrado nesta loja.')).not.toBeInTheDocument();
  });

  it('o sucesso leva à lista com o aviso "Dados do cliente excluídos."', async () => {
    await abrirConfirmacao([204]);

    await confirmar();
    await waitFor(() => expect(roteadorSimulado.push).toHaveBeenCalledWith('/painel/clientes'));
    cleanup();

    simularRespostasApi([200, sessaoLojista], [200, { clientes: [], proximoCursor: null }]);
    renderizar(<TelaClientes />);
    expect(await screen.findByText('Dados do cliente excluídos.')).toBeInTheDocument();
  });

  it('com o painel somente leitura o botão continua habilitado e funciona (E7-3 (a))', async () => {
    estado.somenteLeitura = true;
    await abrirConfirmacao([204]);

    expect(screen.getByRole('button', { name: 'Excluir dados' })).toBeEnabled();
    await confirmar();

    await waitFor(() => expect(roteadorSimulado.push).toHaveBeenCalledWith('/painel/clientes'));
  });
});
