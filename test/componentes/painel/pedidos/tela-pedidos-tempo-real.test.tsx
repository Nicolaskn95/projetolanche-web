import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PedidoPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { ContextoAudioFalso, ultimoContextoAudio } from '../../../apoio/audio';
import { chamadaFeita, configurarBaseApi, type RespostaSimulada, simularRespostasApi, URL_API_TESTE } from '../../../apoio/api';
import { sessaoLojista } from '../../../apoio/autenticacao';
import { entregadorJoao } from '../../../apoio/entregas';
import { pedidoPainelEmPreparo, pedidoPainelNovo, pedidoPainelPixPago, respostasAuxiliaresDoKanban } from '../../../apoio/pedidos';
import { socketsCriados, ultimoSocket } from '../../../apoio/tempo-real';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* A releitura pede primeiro os estornos e depois os pedidos (os efeitos dos filhos rodam antes). */
/* Tempo real no Kanban (RF09, E2-6, seção 11.12), com o emissor falso, sem rede. */

const pedidoQueChegou: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c20',
  numero: 20,
  cliente: { nome: 'Diego Ramos', whatsapp: '11955554444' },
};

async function abrirTela(pedidos: readonly PedidoPainel[], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { pedidos }], ...respostasAuxiliaresDoKanban(), ...depois);
  const tela = render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaPedidos />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Novo' });
  await screen.findByRole('button', { name: 'Estornos de hoje 0' });
  // O canal abre num efeito, que pode rodar logo depois de o Kanban aparecer.
  await vi.waitFor(() => ultimoSocket());
  return { fetchSimulado, tela };
}

const coluna = (nome: string) => screen.getByRole('region', { name: nome });
const numerosNaColuna = (nome: string) =>
  within(coluna(nome))
    .queryAllByRole('listitem', { name: /^Pedido #/u })
    .map((item) => item.getAttribute('aria-label'));
const caminho = (fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) =>
  new URL(chamadaFeita(fetchSimulado, indice).url).pathname;

/** Quantas vezes o alerta tocou: cada alerta são dois bipes. */
const alertasTocados = () => ContextoAudioFalso.criados.flatMap((contexto) => contexto.sons).length / 2;

describe('TelaPedidos: tempo real', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre o canal /painel com o token de acesso da sessão no auth, sem tenantId (RNF08)', async () => {
    await abrirTela([]);

    const socket = ultimoSocket();
    expect(socketsCriados).toHaveLength(1);
    expect(socket.url).toBe(`${URL_API_TESTE}/painel`);
    expect(socket.pedidosDeConexao).toBe(1);
    expect(socket.lerAuth()).toEqual({ tokenAcesso: sessaoLojista.tokenAcesso });
  });

  it('a cada connect relê a lista pela rota e substitui o que está na tela', async () => {
    const { fetchSimulado } = await abrirTela(
      [pedidoPainelNovo],
      ...respostasAuxiliaresDoKanban(),
      [200, { pedidos: [pedidoPainelEmPreparo] }],
      ...respostasAuxiliaresDoKanban(),
      [200, { pedidos: [pedidoPainelNovo, pedidoPainelEmPreparo] }],
    );

    ultimoSocket().simularConexao();
    await screen.findByRole('listitem', { name: 'Pedido #13' });
    expect(numerosNaColuna('Novo')).toEqual([]);
    expect(caminho(fetchSimulado, 5)).toBe('/api/painel/pedidos/estornos-pix');
    expect(caminho(fetchSimulado, 8)).toBe('/api/painel/pedidos');

    ultimoSocket().simularConexao();
    await screen.findByRole('listitem', { name: 'Pedido #12' });
    expect(fetchSimulado).toHaveBeenCalledTimes(13);
  });

  it('pedido:recebido põe o cartão na coluna Novo e toca o alerta uma vez (RF09, E2-6)', async () => {
    await abrirTela([pedidoPainelNovo]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));

    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });

    expect(numerosNaColuna('Novo')).toEqual(['Pedido #12', 'Pedido #20']);
    expect(within(coluna('Novo')).getByText('Diego Ramos')).toBeInTheDocument();
    expect(alertasTocados()).toBe(1);
  });

  it('pedido:recebido de pedido PIX pago entra em Novo com o selo e toca o alerta (seção 5.4)', async () => {
    await abrirTela([pedidoPainelNovo]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));

    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoPainelPixPago });

    expect(numerosNaColuna('Novo')).toEqual(['Pedido #12', 'Pedido #21']);
    expect(within(coluna('Novo')).getByText('PIX pago · Mercado Pago')).toBeInTheDocument();
    expect(alertasTocados()).toBe(1);
  });

  it('pedido:atualizado troca o cartão de coluna, sem tocar som', async () => {
    await abrirTela([pedidoPainelNovo]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));

    ultimoSocket().simularEvento('pedido:atualizado', {
      pedido: { ...pedidoPainelNovo, status: 'confirmado', acoes: pedidoPainelEmPreparo.acoes },
    });

    expect(numerosNaColuna('Novo')).toEqual([]);
    expect(numerosNaColuna('Confirmado')).toEqual(['Pedido #12']);
    expect(alertasTocados()).toBe(0);
  });

  it('pedido:atualizado com entregador preenchido mostra o nome no cartão em Saiu / Pronto', async () => {
    await abrirTela([pedidoPainelEmPreparo]);

    ultimoSocket().simularEvento('pedido:atualizado', {
      pedido: {
        ...pedidoPainelEmPreparo,
        status: 'saiu_para_entrega',
        acoes: { proximoStatus: 'concluido', podeRecusar: false, podeCancelar: true },
        entregador: { id: entregadorJoao.id, nome: entregadorJoao.nome },
      },
    });

    expect(numerosNaColuna('Em Preparo')).toEqual([]);
    expect(numerosNaColuna('Saiu / Pronto')).toEqual(['Pedido #13']);
    expect(within(screen.getByRole('listitem', { name: 'Pedido #13' })).getByText('Entregador: João Motoboy')).toBeInTheDocument();
  });

  it('pedido:recebido com entregador preenchido mostra o nome no cartão', async () => {
    await abrirTela([]);

    ultimoSocket().simularEvento('pedido:recebido', {
      pedido: {
        ...pedidoQueChegou,
        entregador: { id: entregadorJoao.id, nome: entregadorJoao.nome },
      },
    });

    expect(numerosNaColuna('Novo')).toEqual(['Pedido #20']);
    expect(within(screen.getByRole('listitem', { name: 'Pedido #20' })).getByText('Entregador: João Motoboy')).toBeInTheDocument();
  });

  it.each(['recusado', 'cancelado'] as const)('pedido:atualizado %s tira o cartão do Kanban', async (status) => {
    await abrirTela([pedidoPainelNovo, pedidoPainelEmPreparo]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...pedidoPainelEmPreparo, status } });

    expect(screen.queryByRole('listitem', { name: 'Pedido #13' })).toBeNull();
    expect(numerosNaColuna('Novo')).toEqual(['Pedido #12']);
  });

  it('carga fora do contrato é descartada e provoca a releitura pela rota', async () => {
    const { fetchSimulado } = await abrirTela([pedidoPainelNovo], ...respostasAuxiliaresDoKanban(), [200, { pedidos: [pedidoPainelEmPreparo] }]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));

    ultimoSocket().simularEvento('pedido:recebido', { pedido: { ...pedidoQueChegou, total: -1 } });

    await screen.findByRole('listitem', { name: 'Pedido #13' });
    expect(screen.queryByRole('listitem', { name: 'Pedido #20' })).toBeNull();
    expect(caminho(fetchSimulado, 5)).toBe('/api/painel/pedidos/estornos-pix');
    expect(caminho(fetchSimulado, 8)).toBe('/api/painel/pedidos');
    expect(alertasTocados()).toBe(0);
  });

  it('desconectado pelo servidor, renova a sessão e reconecta com o token novo', async () => {
    const renovada = { ...sessaoLojista, tokenAcesso: 'token-novo' };
    const { fetchSimulado } = await abrirTela([], [200, renovada]);
    const primeiro = ultimoSocket();

    primeiro.simularDesconexao('io server disconnect');

    await vi.waitFor(() => expect(socketsCriados).toHaveLength(2));
    expect(caminho(fetchSimulado, 5)).toBe('/api/autenticacao/renovar');
    expect(primeiro.fechado).toBe(true);
    expect(ultimoSocket().pedidosDeConexao).toBe(1);
    expect(ultimoSocket().lerAuth()).toEqual({ tokenAcesso: 'token-novo' });
  });

  it('a queda de rede não renova a sessão: o Socket.io reconecta sozinho', async () => {
    const { fetchSimulado } = await abrirTela([]);

    ultimoSocket().simularDesconexao('transport close');

    expect(fetchSimulado).toHaveBeenCalledTimes(5);
    expect(socketsCriados).toHaveLength(1);
  });

  it('ao sair da tela, fecha a conexão', async () => {
    const { tela } = await abrirTela([]);

    tela.unmount();

    expect(ultimoSocket().fechado).toBe(true);
  });
});

describe('TelaPedidos: Ativar som (RF09)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra "Ativar som" até o primeiro gesto; antes dele o pedido chega sem som', async () => {
    await abrirTela([]);

    expect(screen.getByRole('button', { name: 'Ativar som' })).toBeVisible();
    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });
    expect(numerosNaColuna('Novo')).toEqual(['Pedido #20']);
    expect(ContextoAudioFalso.criados).toHaveLength(0);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));

    expect(screen.queryByRole('button', { name: 'Ativar som' })).toBeNull();
    expect(ultimoContextoAudio().retomadas).toBeGreaterThan(0);
  });

  it('antes da escolha um toque ou tecla qualquer não libera o som, e a tela de Pedidos não mostra o ícone', async () => {
    await abrirTela([]);

    await userEvent.setup().keyboard('{Shift}');

    expect(screen.getByRole('button', { name: 'Ativar som' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Desligar som' })).toBeNull();
    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });
    expect(numerosNaColuna('Novo')).toEqual(['Pedido #20']);
    expect(alertasTocados()).toBe(0);
  });

  it('"Agora não": o aviso some, o ícone aparece como "Ligar som" e o pedido novo chega sem som', async () => {
    await abrirTela([]);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Agora não' }));

    expect(screen.queryByRole('button', { name: 'Ativar som' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ligar som' })).toBeVisible();
    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });
    expect(alertasTocados()).toBe(0);
  });
});

describe('TelaPedidos: ícone do som (item 6, R3-9 (a))', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  async function ativarSom() {
    await abrirTela([]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));
  }

  it('depois de ativar, o aviso some e o ícone "Desligar som" fica no topo, sem o texto de desligado', async () => {
    await ativarSom();

    expect(screen.queryByRole('button', { name: 'Ativar som' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Desligar som' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText('Som desligado')).toBeNull();
  });

  it('desligado: mostra "Som desligado", não toca no pedido novo, mas o pedido aparece', async () => {
    await ativarSom();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Desligar som' }));

    expect(screen.getByRole('button', { name: 'Ligar som' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Som desligado')).toBeVisible();
    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });
    expect(numerosNaColuna('Novo')).toEqual(['Pedido #20']);
    expect(alertasTocados()).toBe(0);
  });

  it('ligar de novo volta a tocar', async () => {
    await ativarSom();
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Desligar som' }));

    await usuario.click(screen.getByRole('button', { name: 'Ligar som' }));

    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });
    expect(alertasTocados()).toBe(1);
    expect(screen.queryByText('Som desligado')).toBeNull();
  });
});
