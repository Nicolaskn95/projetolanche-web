import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { TelaWhatsapp } from '@/componentes/painel/whatsapp/tela-whatsapp';
import type { ConexaoWhatsapp, PedidoPainel } from '@/contratos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorSom } from '@/tempo-real/provedor-som';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

import { configurarBaseApi } from '../apoio/api';
import { sessaoLojista } from '../apoio/autenticacao';
import { roteadorSimulado } from '../apoio/navegacao';
import { pedidoPainelNovo } from '../apoio/pedidos';
import { socketsCriados, ultimoSocket } from '../apoio/tempo-real';
import { cargaWhatsapp, whatsappCaido, whatsappConectado, whatsappDesconectado } from '../apoio/whatsapp';

vi.mock('next/navigation', async () => (await import('../apoio/navegacao')).moduloNavegacaoSimulado);

/* Canal /painel aberto uma vez pelo layout interno e faixa de queda do WhatsApp (RF30, E4-1 (a)). */

/** A API simulada responde por rota; `whatsapp` é o que o servidor devolveria na próxima leitura. */
function simularApi(whatsapp: { atual: ConexaoWhatsapp }, pedidos: PedidoPainel[] = [pedidoPainelNovo]) {
  const fetchSimulado = vi.fn(async (url: URL) => {
    const caminho = new URL(String(url)).pathname;
    if (caminho.endsWith('/whatsapp')) return Response.json(whatsapp.atual);
    if (caminho.includes('/estornos')) return Response.json({ pedidos: [] });
    if (caminho.endsWith('/cancelados-automaticamente')) return Response.json({ pedidos: [] });
    if (caminho.endsWith('/pedidos')) return Response.json({ pedidos });
    return Response.json(sessaoLojista);
  });
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

function arvore(tela: React.ReactNode) {
  return (
    <ProvedorSessao>
      <ProvedorTempoRealPainel>
        <CascaPainel>{tela}</CascaPainel>
      </ProvedorTempoRealPainel>
    </ProvedorSessao>
  );
}

async function abrir(whatsapp: { atual: ConexaoWhatsapp }, tela: React.ReactNode = <p>Conteúdo da tela</p>) {
  simularApi(whatsapp);
  const renderizado = render(arvore(tela));
  await screen.findByRole('navigation');
  await vi.waitFor(() => ultimoSocket());
  return renderizado;
}

const sessaoEncerrada = { valor: false };
const faixa = () => screen.queryByRole('alert');

describe('faixa de queda do WhatsApp', () => {
  beforeEach(() => {
    configurarBaseApi();
    socketsCriados.length = 0;
    sessaoEncerrada.valor = false;
    roteadorSimulado.replace.mockReset();
  });

  it('ao abrir com caiuEm preenchido mostra data e hora da loja e o link para conectar', async () => {
    await abrir({ atual: whatsappCaido });

    expect(await screen.findByRole('alert')).toHaveTextContent('WhatsApp desconectado desde 21/11/2026 às 11:30');
    expect(screen.getByRole('link', { name: 'Conectar WhatsApp' })).toHaveAttribute('href', '/painel/whatsapp');
  });

  it('na tela de WhatsApp a faixa global é o único aviso da queda, sem repetir o aviso na tela', async () => {
    await abrir({ atual: whatsappCaido }, <TelaWhatsapp />);

    expect(await screen.findByRole('alert')).toHaveTextContent('WhatsApp desconectado desde 21/11/2026 às 11:30');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('sem queda não mostra a faixa', async () => {
    await abrir({ atual: whatsappConectado });

    expect(faixa()).not.toBeInTheDocument();
  });

  it('aparece ao receber whatsapp:atualizado com caiuEm e some quando volta a null, sem recarregar', async () => {
    await abrir({ atual: whatsappConectado });

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappCaido, null));
    expect(await screen.findByRole('alert')).toHaveTextContent('21/11/2026 às 11:30');

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappConectado, null));
    await vi.waitFor(() => expect(faixa()).not.toBeInTheDocument());
  });

  it('a cada connect relê a situação e a faixa some quando a leitura traz caiuEm nulo', async () => {
    const servidor = { atual: whatsappCaido };
    await abrir(servidor);
    await screen.findByRole('alert');

    servidor.atual = whatsappDesconectado;
    ultimoSocket().simularConexao();

    await vi.waitFor(() => expect(faixa()).not.toBeInTheDocument());
  });

  it('carga fora do contrato é descartada e a situação é relida pela rota', async () => {
    const servidor = { atual: whatsappConectado };
    await abrir(servidor);

    servidor.atual = whatsappCaido;
    ultimoSocket().simularEvento('whatsapp:atualizado', { conexao: { situacao: 'quebrado' } });

    expect(await screen.findByRole('alert')).toHaveTextContent('WhatsApp desconectado desde');
  });
});

describe('conexão única do canal /painel', () => {
  beforeEach(() => {
    configurarBaseApi();
    socketsCriados.length = 0;
  });

  it('Kanban e tela de WhatsApp juntos reutilizam uma só conexão, e cada um recebe os seus eventos', async () => {
    await abrir(
      { atual: whatsappDesconectado },
      <>
        <ProvedorSom><TelaPedidos /></ProvedorSom>
        <TelaWhatsapp />
      </>,
    );
    await screen.findByRole('region', { name: 'Conexão do WhatsApp' });
    await screen.findByRole('region', { name: 'Novo' });

    expect(socketsCriados).toHaveLength(1);

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappConectado, null));
    expect(await screen.findByRole('heading', { name: /WhatsApp conectado/ })).toBeInTheDocument();

    ultimoSocket().simularEvento('pedido:recebido', {
      pedido: { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c20', numero: 20 },
    });
    expect(await screen.findByRole('listitem', { name: /^Pedido #20/ })).toBeInTheDocument();
  });

  it('pedido:cancelado_automaticamente chega ao Kanban pela conexão única e mostra o aviso (RF38)', async () => {
    await abrir({ atual: whatsappDesconectado }, <ProvedorSom><TelaPedidos /></ProvedorSom>);
    await screen.findByRole('region', { name: 'Novo' });

    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', {
      pedido: {
        ...pedidoPainelNovo,
        status: 'cancelado',
        acoes: { proximoStatus: null, podeRecusar: false, podeCancelar: false },
      },
    });

    expect(
      await screen.findByText(new RegExp(`Pedido #${pedidoPainelNovo.numero} cancelado automaticamente`)),
    ).toBeInTheDocument();
  });

  it('pedido fora do contrato é descartado e só a tela que o ouve relê os pedidos', async () => {
    const pedidos = [pedidoPainelNovo];
    const fetchSimulado = simularApi({ atual: whatsappDesconectado }, pedidos);
    render(arvore(<><ProvedorSom><TelaPedidos /></ProvedorSom><TelaWhatsapp /></>));
    await screen.findByRole('region', { name: 'Novo' });
    await vi.waitFor(() => ultimoSocket());
    const antes = fetchSimulado.mock.calls.length;

    pedidos.push({ ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c21', numero: 21 });
    ultimoSocket().simularEvento('pedido:recebido', { pedido: { quebrado: true } });

    expect(await screen.findByRole('listitem', { name: /^Pedido #21/ })).toBeInTheDocument();
    const caminhos = fetchSimulado.mock.calls.slice(antes).map(([url]) => new URL(String(url)).pathname);
    expect(caminhos.some((c) => c.endsWith('/whatsapp'))).toBe(false);
  });

  it('derrubada pelo servidor porque a sessão foi encerrada em outro aparelho (RF39), leva ao login e não reconecta', async () => {
    const fetchSimulado = simularApi({ atual: whatsappConectado });
    fetchSimulado.mockImplementation(async (url: URL) => {
      const caminho = new URL(String(url)).pathname;
      if (caminho === '/api/autenticacao/renovar' && sessaoEncerrada.valor) {
        return Response.json({ codigo: 'SESSAO_INVALIDA', mensagem: 'Sessão encerrada.', detalhes: [] }, { status: 401 });
      }
      return Response.json(caminho.endsWith('/whatsapp') ? whatsappConectado : sessaoLojista);
    });
    render(arvore(<p>Conteúdo da tela</p>));
    await screen.findByRole('navigation');
    const socket = await vi.waitFor(() => ultimoSocket());
    const conexoes = socket.pedidosDeConexao;

    sessaoEncerrada.valor = true;
    socket.simularDesconexao('io server disconnect');

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
    expect(socket.fechado).toBe(true);
    expect(socket.pedidosDeConexao).toBe(conexoes);
    expect(socketsCriados).toHaveLength(1);
  });

  it('a conexão é encerrada ao sair do painel', async () => {
    const { unmount } = await abrir({ atual: whatsappConectado });

    unmount();

    expect(ultimoSocket().fechado).toBe(true);
  });
});
