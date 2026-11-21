import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CAMINHO_TEMPO_REAL,
  canalAcompanhamento,
  canalPainel,
  eventoPedidoAtualizadoPainel,
  eventoPedidoRecebido,
} from '@/contratos';
import { abrirCanal, acompanharCanal, ouvinte } from '@/tempo-real/conexao-tempo-real';

import { configurarBaseApi, URL_API_TESTE } from '../apoio/api';
import { pedidoPainelNovo } from '../apoio/pedidos';
import { ultimoSocket } from '../apoio/tempo-real';

/* A conexão com o Socket.io atrás da interface pequena da seção 3.8, e a regra da seção 11.12. */

describe('abrirCanal', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('aponta para o canal na base da API, no caminho do tempo real, sem conectar antes da hora', () => {
    abrirCanal(canalPainel, () => ({ tokenAcesso: 'token-1' }));

    const socket = ultimoSocket();
    expect(socket.url).toBe(`${URL_API_TESTE}/painel`);
    expect(socket.opcoes.path).toBe(CAMINHO_TEMPO_REAL);
    expect(socket.opcoes.autoConnect).toBe(false);
    expect(socket.pedidosDeConexao).toBe(0);
  });

  it('lê a autenticação na hora de cada handshake, pela função recebida', () => {
    let token = 'token-1';
    abrirCanal(canalPainel, () => ({ tokenAcesso: token }));
    const socket = ultimoSocket();

    expect(socket.lerAuth()).toEqual({ tokenAcesso: 'token-1' });
    token = 'token-2';
    expect(socket.lerAuth()).toEqual({ tokenAcesso: 'token-2' });
  });

  it('conecta, avisa a conexão e os eventos, e desconecta quando pedido', () => {
    const conexao = abrirCanal(canalAcompanhamento, () => ({ slug: 'lanche-do-ze', tokenAcompanhamento: 'x' }));
    const socket = ultimoSocket();
    const aoConectar = vi.fn();
    const aoReceber = vi.fn();
    conexao.aoConectar(aoConectar);
    conexao.aoReceber('pedido:atualizado', aoReceber);

    conexao.conectar();
    socket.simularConexao();
    socket.simularEvento('pedido:atualizado', { pedido: 1 });
    conexao.desconectar();

    expect(socket.url).toBe(`${URL_API_TESTE}/acompanhamento`);
    expect(socket.pedidosDeConexao).toBe(1);
    expect(aoConectar).toHaveBeenCalledOnce();
    expect(aoReceber).toHaveBeenCalledWith({ pedido: 1 });
    expect(socket.fechado).toBe(true);
  });

  it('avisa só a desconexão feita pelo servidor, não a queda de rede', () => {
    const conexao = abrirCanal(canalPainel, () => ({ tokenAcesso: 'token-1' }));
    const aoSerDesconectada = vi.fn();
    conexao.aoSerDesconectadaPeloServidor(aoSerDesconectada);

    ultimoSocket().simularDesconexao('transport close');
    expect(aoSerDesconectada).not.toHaveBeenCalled();

    ultimoSocket().simularDesconexao('io server disconnect');
    expect(aoSerDesconectada).toHaveBeenCalledOnce();
  });
});

describe('acompanharCanal', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  function acompanhar() {
    const conexao = abrirCanal(canalPainel, () => ({ tokenAcesso: 'token-1' }));
    const reler = vi.fn();
    const recebido = vi.fn();
    const atualizado = vi.fn();
    acompanharCanal(conexao, reler, [
      ouvinte(eventoPedidoRecebido, recebido),
      ouvinte(eventoPedidoAtualizadoPainel, atualizado),
    ]);
    return { socket: ultimoSocket(), reler, recebido, atualizado };
  }

  it('conecta e relê pela rota a cada connect, o primeiro e as reconexões', () => {
    const { socket, reler } = acompanhar();

    expect(socket.pedidosDeConexao).toBe(1);
    expect(reler).not.toHaveBeenCalled();
    socket.simularConexao();
    socket.simularConexao();
    expect(reler).toHaveBeenCalledTimes(2);
  });

  it('entrega a carga validada pelo esquema do evento ao ouvinte dele', () => {
    const { socket, reler, recebido, atualizado } = acompanhar();

    socket.simularEvento('pedido:recebido', { pedido: pedidoPainelNovo, extra: 'some' });

    expect(recebido).toHaveBeenCalledWith({ pedido: pedidoPainelNovo });
    expect(atualizado).not.toHaveBeenCalled();
    expect(reler).not.toHaveBeenCalled();
  });

  it('descarta a carga fora do contrato e relê pela rota', () => {
    const { socket, reler, atualizado } = acompanhar();

    socket.simularEvento('pedido:atualizado', { pedido: { ...pedidoPainelNovo, total: 'muito' } });

    expect(atualizado).not.toHaveBeenCalled();
    expect(reler).toHaveBeenCalledOnce();
  });
});
