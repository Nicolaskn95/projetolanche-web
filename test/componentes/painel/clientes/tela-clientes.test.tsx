import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaClientes } from '@/componentes/painel/clientes/tela-clientes';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { clienteJoao, clienteMaria, CURSOR_CLIENTES, listaClientes } from '../../../apoio/clientes';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Lista de clientes em /painel/clientes (RF13). */

function abrirTela(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaClientes />
      </CascaPainel>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

const urlDaChamada = (fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) =>
  chamadaFeita(fetchSimulado, indice).url;

describe('TelaClientes', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra nome, WhatsApp formatado, total de pedidos e a data do último pedido no fuso da loja', async () => {
    abrirTela([200, listaClientes]);

    const itens = within(await screen.findByRole('list', { name: 'Clientes da loja' })).getAllByRole('listitem');

    expect(itens).toHaveLength(2);
    expect(itens[0]).toHaveTextContent('Maria Souza');
    expect(itens[0]).toHaveTextContent('(11) 98765-4321');
    expect(itens[0]).toHaveTextContent('5 pedidos');
    expect(itens[0]).toHaveTextContent('21/11/2026');
    expect(itens[1]).toHaveTextContent('(11) 3456-7890');
    expect(itens[1]).toHaveTextContent('1 pedido');
    expect(itens[1]).not.toHaveTextContent('1 pedidos');
  });

  it('cada cliente leva ao histórico dele', async () => {
    abrirTela([200, listaClientes]);

    expect(await screen.findByRole('link', { name: /Maria Souza/ })).toHaveAttribute(
      'href',
      `/painel/clientes/${clienteMaria.id}`,
    );
    expect(screen.getByRole('link', { name: /João Lima/ })).toHaveAttribute('href', `/painel/clientes/${clienteJoao.id}`);
  });

  it('lista vazia mostra o texto de orientação e nenhum "Carregar mais"', async () => {
    abrirTela([200, { clientes: [], proximoCursor: null }]);

    expect(await screen.findByText('Nenhum cliente ainda.')).toBeInTheDocument();
    expect(screen.getByText('Os clientes aparecem aqui depois do primeiro pedido.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('"Carregar mais" acrescenta a página seguinte com o cursor e some quando ele é null', async () => {
    const fetchSimulado = abrirTela(
      [200, { clientes: [clienteMaria], proximoCursor: CURSOR_CLIENTES }],
      [200, { clientes: [clienteJoao], proximoCursor: null }],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    expect(await screen.findByRole('link', { name: /João Lima/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Maria Souza/ })).toBeInTheDocument();
    expect(urlDaChamada(fetchSimulado, 1)).toMatch(/\/api\/painel\/clientes$/);
    expect(urlDaChamada(fetchSimulado, 2)).toMatch(new RegExp(`/api/painel/clientes\\?cursor=${CURSOR_CLIENTES}$`));
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('enquanto a página seguinte carrega, o botão fica travado e o segundo clique não chama a API', async () => {
    const fetchSimulado = abrirTela([200, { clientes: [clienteMaria], proximoCursor: CURSOR_CLIENTES }]);
    const botao = await screen.findByRole('button', { name: 'Carregar mais' });
    // A segunda página nunca responde: o botão fica no estado de carregando.
    fetchSimulado.mockImplementation(() => new Promise<Response>(() => undefined));

    await userEvent.click(botao);
    await userEvent.click(botao);

    expect(botao).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('cursor recusado (VALIDACAO) relê a primeira página', async () => {
    const fetchSimulado = abrirTela(
      [200, { clientes: [clienteMaria], proximoCursor: CURSOR_CLIENTES }],
      [400, respostaErro('VALIDACAO', 'Página inválida.')],
      [200, listaClientes],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    expect(await screen.findByRole('link', { name: /João Lima/ })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Página inválida.');
    expect(urlDaChamada(fetchSimulado, 3)).toMatch(/\/api\/painel\/clientes$/);
  });

  it('falha ao abrir a lista mostra o aviso com "Tentar de novo"', async () => {
    abrirTela(FALHA_DE_REDE, [200, listaClientes]);

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('link', { name: /Maria Souza/ })).toBeInTheDocument();
  });

  it('não grava nome nem WhatsApp no localStorage nem no console', async () => {
    const log = vi.spyOn(console, 'log');
    abrirTela([200, listaClientes]);
    await screen.findByRole('link', { name: /Maria Souza/ });

    expect(JSON.stringify({ ...localStorage })).not.toMatch(/Maria|11987654321/);
    expect(log).not.toHaveBeenCalled();
  });
});
