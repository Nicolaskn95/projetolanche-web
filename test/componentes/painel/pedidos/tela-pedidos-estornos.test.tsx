import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PedidoPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorSom } from '@/tempo-real/provedor-som';

import { chamadaFeita, configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { pedidoPainelComEstorno, pedidoPainelNovo, pedidoPainelPixPago, respostasAuxiliaresDoKanban } from '../../../apoio/pedidos';
import { ultimoSocket } from '../../../apoio/tempo-real';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Resultado do estorno no painel: lista "Estornos de hoje" e aviso (RF26, E3-5 (b), seção 11.19). */

const estornado = pedidoPainelComEstorno('estornado');
const pendente: PedidoPainel = { ...pedidoPainelComEstorno('estorno_pendente', 'cancelado'), id: '65f1a2b3c4d5e6f708193c30', numero: 30, cliente: { nome: 'Gil Maia', whatsapp: '11933332222' } };
const falhou: PedidoPainel = { ...pedidoPainelComEstorno('estorno_falhou'), id: '65f1a2b3c4d5e6f708193c31', numero: 31 };

async function abrirTela(estornos: readonly PedidoPainel[], pedidos: readonly PedidoPainel[] = [], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { pedidos }], ...respostasAuxiliaresDoKanban(estornos), ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <ProvedorSom><TelaPedidos /></ProvedorSom>
      </CascaPainel>
    </ProvedorSessao>,
  );
  await userEvent.click(await screen.findByRole('button', { name: /^Estornos de hoje/u }));
  await screen.findByRole('dialog', { name: 'Estornos de hoje' });
  await vi.waitFor(() => expect(screen.queryByText('Carregando os estornos…')).toBeNull());
  await vi.waitFor(() => ultimoSocket());
  return fetchSimulado;
}

const lista = () => screen.getByRole('dialog', { name: 'Estornos de hoje' });
const texto = (elemento: HTMLElement) => elemento.textContent?.replace(/\s/gu, ' ');
const linhas = () => within(lista()).queryAllByRole('listitem').map((linha) => linha.textContent?.replace(/\s/gu, ' '));
const caminho = (fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) =>
  new URL(chamadaFeita(fetchSimulado, indice).url).pathname;

describe('TelaPedidos: lista Estornos de hoje', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('ao abrir lê as duas rotas e mostra cada estorno com número, cliente, total, status e situação', async () => {
    const fetchSimulado = await abrirTela([pendente, falhou, estornado]);

    expect(caminho(fetchSimulado, 1)).toBe('/api/painel/pedidos');
    expect(caminho(fetchSimulado, 2)).toBe('/api/painel/pedidos/estornos-pix');
    const [primeira, segunda, terceira] = within(lista()).getAllByRole('listitem');
    expect(within(primeira).getByText('#30')).toBeInTheDocument();
    expect(within(primeira).getByText('Gil Maia')).toBeInTheDocument();
    expect(within(primeira).getByText('Cancelado')).toBeInTheDocument();
    expect(within(primeira).getByText('Estorno solicitado')).toBeInTheDocument();
    expect(within(segunda).getByText('#31')).toBeInTheDocument();
    expect(within(terceira).getByText('#21')).toBeInTheDocument();
    expect(within(terceira).getByText('Estornado')).toBeInTheDocument();
    expect(texto(within(terceira).getByText(/^R\$/u))).toBe('R$ 58,00');
    expect(within(segunda).getByText('Estorno não realizado')).toBeInTheDocument();
    expect(within(segunda).getByText('Recusado')).toBeInTheDocument();
  });

  it('só o estorno que falhou traz a orientação', async () => {
    await abrirTela([pendente, falhou, estornado]);

    expect(within(lista()).getAllByText('Devolva o valor pela sua conta no Mercado Pago.')).toHaveLength(1);
  });

  it('estorno de pedido com os dados do cliente excluídos mostra o texto no lugar do nome (RNF09)', async () => {
    await abrirTela([{ ...estornado, cliente: null }]);

    expect(within(lista()).getByText('Dados do cliente excluídos')).toBeInTheDocument();
  });

  it('lista vazia mostra "Nenhum estorno hoje."', async () => {
    await abrirTela([]);

    expect(within(lista()).getByText('Nenhum estorno hoje.')).toBeInTheDocument();
  });

  it('a lista fica fora das colunas do Kanban', async () => {
    await abrirTela([pendente], [pedidoPainelNovo]);

    expect(within(screen.getByRole('region', { name: 'Novo' })).queryByText('Gil Maia')).toBeNull();
    expect(screen.queryByRole('listitem', { name: 'Pedido #30' })).toBeNull();
  });

  it('a cada connect lê as duas rotas de novo', async () => {
    const fetchSimulado = await abrirTela(
      [],
      [],
      ...respostasAuxiliaresDoKanban([falhou]),
      [200, { pedidos: [pedidoPainelNovo] }],
    );

    ultimoSocket().simularConexao();

    await within(await screen.findByRole('dialog', { name: 'Estornos de hoje' })).findByText('Estorno não realizado');
    expect(caminho(fetchSimulado, 5)).toBe('/api/painel/pedidos/estornos-pix');
    expect(caminho(fetchSimulado, 8)).toBe('/api/painel/pedidos');
    expect(screen.getByRole('listitem', { name: 'Pedido #12' })).toBeInTheDocument();
  });

  it('se a lista de estornos não abrir, o Kanban continua e dá para tentar de novo', async () => {
    simularRespostasApi([200, sessaoLojista], [200, { pedidos: [pedidoPainelNovo] }], [500, respostaErro('ERRO_INTERNO')], ...respostasAuxiliaresDoKanban().slice(1), [200, { pedidos: [falhou] }]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <ProvedorSom><TelaPedidos /></ProvedorSom>
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Estornos de hoje' }));
    expect(await screen.findByText('Não foi possível abrir os estornos de hoje.')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Pedido #12' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await within(lista()).findByText('Estorno não realizado')).toBeInTheDocument();
  });
});

describe('TelaPedidos: modal de Estornos de hoje (item 15)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  async function abrirSemModal(estornos: readonly PedidoPainel[]) {
    simularRespostasApi([200, sessaoLojista], [200, { pedidos: [pedidoPainelNovo] }], ...respostasAuxiliaresDoKanban(estornos));
    render(
      <ProvedorSessao>
        <CascaPainel>
          <ProvedorSom><TelaPedidos /></ProvedorSom>
        </CascaPainel>
      </ProvedorSessao>,
    );
  }

  it('a página não tem mais a seção; o botão traz a quantidade e abre o modal com a lista', async () => {
    await abrirSemModal([pendente, falhou]);

    const botao = await screen.findByRole('button', { name: 'Estornos de hoje 2' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Estornos de hoje' })).toBeNull();
    await userEvent.click(botao);

    const modal = screen.getByRole('dialog', { name: 'Estornos de hoje' });
    expect(within(modal).getAllByRole('listitem')).toHaveLength(2);
  });

  it('Fechar e Esc fecham o modal', async () => {
    await abrirSemModal([]);
    await userEvent.click(await screen.findByRole('button', { name: 'Estornos de hoje 0' }));
    expect(within(screen.getByRole('dialog')).getByText('Nenhum estorno hoje.')).toBeInTheDocument();

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Estornos de hoje 0' }));
    screen.getByRole('dialog').dispatchEvent(new Event('close'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('TelaPedidos: estorno em tempo real', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('estorno pendente entra no topo da lista, sem aviso e sem voltar às colunas', async () => {
    await abrirTela([estornado], [pedidoPainelNovo]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: pendente });

    expect(linhas()).toHaveLength(2);
    expect(linhas()[0]).toContain('Gil Maia');
    expect(screen.queryByRole('button', { name: /Fechar aviso/u })).toBeNull();
    expect(screen.queryByRole('listitem', { name: 'Pedido #30' })).toBeNull();
  });

  it('estornado troca a linha pelo id, avisa e o aviso fica até o lojista fechar', async () => {
    await abrirTela([pendente]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...pendente, pagamento: { ...pendente.pagamento, pix: { provedor: 'mercado_pago', situacao: 'estornado' } } } });

    expect(linhas()).toHaveLength(1);
    expect(within(lista()).getByText('Estornado')).toBeInTheDocument();
    expect(screen.getByText('Estorno do pedido #30 concluído.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso do pedido #30' }));
    expect(screen.queryByText('Estorno do pedido #30 concluído.')).toBeNull();
  });

  it('estorno que falhou avisa para devolver pela conta no Mercado Pago', async () => {
    await abrirTela([]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: falhou });

    expect(
      screen.getByText('Estorno do pedido #31 não realizado: devolva o valor pela sua conta no Mercado Pago.'),
    ).toBeInTheDocument();
    expect(within(lista()).getByText('Estorno não realizado')).toHaveAttribute('data-falhou', 'true');
    expect(screen.getByText(/^Estorno do pedido #31/u).parentElement).toHaveAttribute('data-falhou', 'true');
  });

  it('o aviso de estorno concluído e a linha não ficam marcados como falha', async () => {
    await abrirTela([]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: estornado });

    expect(within(lista()).getByText('Estornado')).toHaveAttribute('data-falhou', 'false');
    expect(screen.getByText('Estorno do pedido #21 concluído.').parentElement).toHaveAttribute('data-falhou', 'false');
  });

  it('o mesmo resultado repetido não duplica o aviso', async () => {
    await abrirTela([]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: estornado });
    ultimoSocket().simularEvento('pedido:atualizado', { pedido: estornado });

    expect(screen.getAllByText('Estorno do pedido #21 concluído.')).toHaveLength(1);
  });

  it('pedido sem PIX ou com PIX sem pagamento não mexe na lista nem avisa', async () => {
    await abrirTela([estornado], [pedidoPainelNovo]);
    const expirado: PedidoPainel = { ...pedidoPainelPixPago, status: 'cancelado', pagamento: { ...pedidoPainelPixPago.pagamento, pix: { provedor: 'mercado_pago', situacao: 'expirado' } } };

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...pedidoPainelNovo, status: 'recusado' } });
    ultimoSocket().simularEvento('pedido:atualizado', { pedido: expirado });

    expect(linhas()).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Fechar aviso/u })).toBeNull();
  });

  it('carga fora do esquema é descartada e a tela relê as duas rotas', async () => {
    const fetchSimulado = await abrirTela([], [], ...respostasAuxiliaresDoKanban([falhou]), [200, { pedidos: [] }]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...falhou, total: -1 } });

    expect(await within(lista()).findByText('Estorno não realizado')).toBeInTheDocument();
    expect(caminho(fetchSimulado, 5)).toBe('/api/painel/pedidos/estornos-pix');
    expect(caminho(fetchSimulado, 8)).toBe('/api/painel/pedidos');
    expect(screen.queryByRole('button', { name: /Fechar aviso/u })).toBeNull();
  });

  it('a resposta da recusa com estorno solicitado põe a linha na lista, sem aviso', async () => {
    const recusado = { ...pedidoPainelComEstorno('estorno_pendente'), id: pedidoPainelPixPago.id, numero: pedidoPainelPixPago.numero };
    await abrirTela([], [{ ...pedidoPainelPixPago }], [200, recusado]);

    await userEvent.click(within(screen.getByRole('listitem', { name: 'Pedido #21' })).getByRole('button', { name: 'Recusar' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Recusar o pedido #21' }));
    await userEvent.type(dialogo.getByLabelText('Motivo'), 'Acabou o pão.');
    await userEvent.click(dialogo.getByRole('button', { name: 'Recusar pedido' }));

    expect(await within(lista()).findByText('Estorno solicitado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fechar aviso/u })).toBeNull();
  });
});
