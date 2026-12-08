import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PedidoPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorSom } from '@/tempo-real/provedor-som';

import { configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { sessaoLojista } from '../../../apoio/autenticacao';
import { entregadorJoao } from '../../../apoio/entregas';
import { pedidoPainelConcluido, pedidoPainelEmPreparo, pedidoPainelNovo, respostasAuxiliaresDoKanban } from '../../../apoio/pedidos';
import { ultimoSocket } from '../../../apoio/tempo-real';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Kanban no celular: abas por coluna e botão de ação rápida (item 5 da rc.3, R3-3 (a)). */

const pedidoQueChegou: PedidoPainel = { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c20', numero: 20 };

async function abrirNoCelular(pedidos: readonly PedidoPainel[], ...depois: RespostaSimulada[]) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: false, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }));
  simularRespostasApi([200, sessaoLojista], [200, { pedidos }], ...respostasAuxiliaresDoKanban(), ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <ProvedorSom><TelaPedidos /></ProvedorSom>
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('tablist', { name: 'Colunas dos pedidos' });
  await vi.waitFor(() => ultimoSocket());
}

const abas = () => screen.getAllByRole('tab').map((aba) => aba.textContent);
const cartao = (numero: number) => screen.getByRole('listitem', { name: `Pedido #${numero}` });

describe('TelaPedidos no celular: abas', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('uma aba por coluna, na ordem, com a quantidade; mostra só a coluna da aba aberta', async () => {
    await abrirNoCelular([pedidoPainelConcluido, pedidoPainelNovo, pedidoPainelEmPreparo]);

    expect(abas()).toEqual(['Novo1', 'Confirmado0', 'Em Preparo1', 'Saiu / Pronto0', 'Concluído1']);
    expect(screen.getByRole('tab', { name: /^Novo/u })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName(/Novo/u);
    expect(cartao(12)).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'Pedido #13' })).toBeNull();

    await userEvent.click(screen.getByRole('tab', { name: /^Em Preparo/u }));

    expect(screen.getByRole('tab', { name: /^Em Preparo/u })).toHaveAttribute('aria-selected', 'true');
    expect(cartao(13)).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'Pedido #12' })).toBeNull();
  });

  it('as setas, Home e End trocam de aba e levam o foco', async () => {
    await abrirNoCelular([]);
    const usuario = userEvent.setup();
    screen.getByRole('tab', { name: /^Novo/u }).focus();

    await usuario.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /^Confirmado/u })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /^Confirmado/u })).toHaveAttribute('aria-selected', 'true');
    await usuario.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /^Concluído/u })).toHaveFocus();
    await usuario.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: /^Novo/u })).toHaveFocus();
    await usuario.keyboard('{End}');
    expect(screen.getByRole('tab', { name: /^Concluído/u })).toHaveFocus();
    await usuario.keyboard('a');
    expect(screen.getByRole('tab', { name: /^Concluído/u })).toHaveAttribute('aria-selected', 'true');
  });

  it('só a aba aberta entra na ordem do Tab', async () => {
    await abrirNoCelular([]);

    expect(screen.getByRole('tab', { name: /^Novo/u })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: /^Confirmado/u })).toHaveAttribute('tabindex', '-1');
  });

  it('pedido novo com outra aba aberta muda a contagem da aba Novo e toca o alerta', async () => {
    await abrirNoCelular([pedidoPainelEmPreparo]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));
    await userEvent.click(screen.getByRole('tab', { name: /^Em Preparo/u }));

    ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoQueChegou });

    expect(screen.getByRole('tab', { name: /^Novo/u })).toHaveTextContent('Novo1');
    expect(cartao(13)).toBeInTheDocument();
  });
});

describe('TelaPedidos no celular: ação rápida', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('o botão do cartão avança o pedido, e o cartão passa para a aba seguinte', async () => {
    const confirmado: PedidoPainel = { ...pedidoPainelNovo, status: 'confirmado', acoes: { proximoStatus: 'em_preparo', podeRecusar: false, podeCancelar: true } };
    await abrirNoCelular([pedidoPainelNovo], [200, confirmado]);

    await userEvent.click(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' }));

    expect(await screen.findByText('Pedido #12 foi para Confirmado.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Novo/u })).toHaveTextContent('Novo0');
    expect(screen.getByRole('tab', { name: /^Confirmado/u })).toHaveTextContent('Confirmado1');
  });

  it('em Saiu para Entrega abre o diálogo do despacho, como o botão de avançar', async () => {
    await abrirNoCelular([pedidoPainelEmPreparo], [200, { entregadores: [entregadorJoao] }]);
    await userEvent.click(screen.getByRole('tab', { name: /^Em Preparo/u }));

    await userEvent.click(within(cartao(13)).getByRole('button', { name: 'Marcar como Saiu para Entrega' }));

    expect(await screen.findByRole('dialog', { name: 'Despachar o pedido #13' })).toBeInTheDocument();
  });

  it('sem proximoStatus o cartão não tem botão de avanço', async () => {
    await abrirNoCelular([pedidoPainelConcluido]);
    await userEvent.click(screen.getByRole('tab', { name: /^Concluído/u }));

    expect(within(cartao(9)).queryByRole('button')).toBeNull();
  });

  it('o botão trava durante o envio: o toque duplo não avança duas casas', async () => {
    await abrirNoCelular([pedidoPainelNovo]);
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));
    const botao = within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' });

    await userEvent.dblClick(botao);

    expect(botao).toBeDisabled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('o botão tem alvo de toque grande no celular', async () => {
    await abrirNoCelular([pedidoPainelNovo]);

    expect(within(cartao(12)).getByRole('button', { name: 'Marcar como Confirmado' })).toHaveClass('max-md:min-h-14');
  });
});
