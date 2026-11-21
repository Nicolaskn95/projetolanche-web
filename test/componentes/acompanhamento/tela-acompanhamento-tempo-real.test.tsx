import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { TelaAcompanhamento } from '@/componentes/acompanhamento/tela-acompanhamento';
import type { PedidoPublico } from '@/contratos';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi, URL_API_TESTE } from '../../apoio/api';
import { cardapioLancheDoZe } from '../../apoio/cardapio-publico';
import { pedidoCriado, TOKEN_ACOMPANHAMENTO } from '../../apoio/pedidos';
import { socketsCriados, ultimoSocket } from '../../apoio/tempo-real';

/* Tempo real na página de acompanhamento (RF17, seção 11.12), com o emissor falso, sem rede. */

const loja = cardapioLancheDoZe.loja;
const confirmado: PedidoPublico = { ...pedidoCriado, status: 'confirmado', podeCancelar: false };
const emPreparo: PedidoPublico = { ...confirmado, status: 'em_preparo' };

function mostrar() {
  return render(<TelaAcompanhamento loja={loja} pedidoInicial={pedidoCriado} />);
}

const statusNaTela = (nome: string) => screen.findByRole('heading', { level: 2, name: nome });

describe('TelaAcompanhamento: tempo real', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre o canal /acompanhamento com o slug e o token do pedido no auth, sem tenantId', () => {
    mostrar();

    const socket = ultimoSocket();
    expect(socketsCriados).toHaveLength(1);
    expect(socket.url).toBe(`${URL_API_TESTE}/acompanhamento`);
    expect(socket.pedidosDeConexao).toBe(1);
    expect(socket.lerAuth()).toEqual({ slug: loja.slug, tokenAcompanhamento: TOKEN_ACOMPANHAMENTO });
  });

  it('pedido:atualizado muda a página sozinho, sem recarregar (aceite do RF17)', async () => {
    const fetchSimulado = simularRespostasApi();
    mostrar();

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: confirmado });

    expect(await statusNaTela('Confirmado')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('a cada connect relê o pedido pela rota e mostra o de agora', async () => {
    const fetchSimulado = simularRespostasApi([200, confirmado], [200, emPreparo]);
    mostrar();

    ultimoSocket().simularConexao();
    expect(await statusNaTela('Confirmado')).toBeVisible();
    ultimoSocket().simularConexao();
    expect(await statusNaTela('Em Preparo')).toBeVisible();

    const { url, opcoes } = chamadaFeita(fetchSimulado, 1);
    expect(new URL(url).pathname).toBe(`/api/publico/lojas/${loja.slug}/pedidos/${TOKEN_ACOMPANHAMENTO}`);
    expect(opcoes.method).toBe('GET');
  });

  it('carga fora do contrato é descartada e provoca a releitura pela rota', async () => {
    const fetchSimulado = simularRespostasApi([200, emPreparo]);
    mostrar();

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...confirmado, status: 'inventado' } });

    expect(await statusNaTela('Em Preparo')).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledOnce();
  });

  it('se a releitura falha, mantém o pedido que já está na tela', async () => {
    const fetchSimulado = simularRespostasApi(FALHA_DE_REDE);
    mostrar();

    ultimoSocket().simularConexao();

    await expect.poll(() => fetchSimulado.mock.calls.length).toBe(1);
    expect(await statusNaTela('Novo')).toBeVisible();
  });

  it('ao sair da página, fecha a conexão', () => {
    const tela = mostrar();

    tela.unmount();

    expect(ultimoSocket().fechado).toBe(true);
  });
});
