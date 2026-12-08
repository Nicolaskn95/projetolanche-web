import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel, PedidoPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorSom } from '@/tempo-real/provedor-som';

import { ContextoAudioFalso } from '../../../apoio/audio';
import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { lojaRecemCriada } from '../../../apoio/lojas';
import {
  pedidoPainelCanceladoAutomaticamente,
  pedidoPainelComPrazo,
  pedidoPainelEmPreparo,
  pedidoPainelNovo,
  respostasAuxiliaresDoKanban,
} from '../../../apoio/pedidos';
import { ultimoSocket } from '../../../apoio/tempo-real';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Faixas da coluna Novo, aviso e lista do cancelamento automático (item 14 da rc.3, RF37, RF38). */

const MIN = 60_000;
const AGORA = Date.parse('2026-12-06T18:00:00.000Z');

/** A hora é falsa; os temporizadores seguem reais, porque o `waitFor` do Testing Library depende deles. */
function pararRelogio() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(AGORA);
}

const numeroDe = (numero: number, base: PedidoPainel = pedidoPainelNovo): PedidoPainel => ({
  ...base,
  id: `65f1a2b3c4d5e6f7081940${String(numero).padStart(2, "0")}`,
  numero,
});

async function abrir(pedidos: readonly PedidoPainel[], resto: { loja?: LojaPainel; cancelados?: readonly PedidoPainel[]; depois?: RespostaSimulada[] } = {}) {
  const fetchSimulado = simularRespostasApi(
    [200, sessaoLojista],
    [200, { pedidos }],
    ...respostasAuxiliaresDoKanban([], resto.cancelados, resto.loja),
    ...(resto.depois ?? []),
  );
  render(
    <ProvedorSessao>
      <CascaPainel>
        <ProvedorSom><TelaPedidos /></ProvedorSom>
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Novo' });
  await screen.findByRole('button', { name: /^Cancelados automaticamente/u });
  await vi.waitFor(() => ultimoSocket());
  return fetchSimulado;
}

const cartao = (numero: number) => screen.getByRole('listitem', { name: `Pedido #${numero}` });
const faixaDe = (numero: number) => cartao(numero).getAttribute('data-faixa');
/** Cada alerta são dois sons; devolve a frequência do primeiro som de cada alerta. */
const primeirosSons = () => ContextoAudioFalso.criados.flatMap((contexto) => contexto.sons).filter((_, indice) => indice % 2 === 0).map((som) => som.frequencia);
const caminho = (fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) => new URL(chamadaFeita(fetchSimulado, indice).url).pathname;

describe('TelaPedidos: faixas da coluna Novo', () => {
  beforeEach(() => {
    configurarBaseApi();
    pararRelogio();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('normal, amarelo e vermelho conforme a fração do prazo (padrão 20% e 40%), com o aviso em texto', async () => {
    await abrir([
      pedidoPainelComPrazo(AGORA, 15, 2 * MIN, numeroDe(1)),
      pedidoPainelComPrazo(AGORA, 15, 4 * MIN + 30_000, numeroDe(2)),
      pedidoPainelComPrazo(AGORA, 15, 8 * MIN, numeroDe(3)),
    ]);

    expect([1, 2, 3].map(faixaDe)).toEqual(['normal', 'amarelo', 'vermelho']);
    expect(within(cartao(1)).queryByText(/aceite|cancelado automaticamente/u)).toBeNull();
    expect(within(cartao(2)).getByText('Aguardando aceite há 4 min')).toBeInTheDocument();
    expect(within(cartao(3)).getByText('Será cancelado automaticamente em 7 min')).toBeInTheDocument();
  });

  it('pedido sem prazoAceite (anterior à rc.3) fica normal, sem aviso', async () => {
    await abrir([numeroDe(1)]);

    expect(faixaDe(1)).toBe('normal');
    expect(cartao(1).querySelector('[data-aviso-aceite]')).toBeNull();
  });

  it('só a coluna Novo recebe as faixas', async () => {
    await abrir([pedidoPainelComPrazo(AGORA, 15, 14 * MIN, pedidoPainelEmPreparo)]);

    expect(faixaDe(13)).toBe('normal');
  });

  it('o relógio da tela recalcula a cada 15 s, sem nova requisição', async () => {
    const intervalos = vi.spyOn(globalThis, 'setInterval');
    const fetchSimulado = await abrir([pedidoPainelComPrazo(AGORA, 15, 3 * MIN - 20_000, numeroDe(1))]);
    const chamadas = fetchSimulado.mock.calls.length;
    const [aoPassar] = intervalos.mock.calls.find(([, atraso]) => atraso === 15_000) ?? [];
    expect(aoPassar).toBeDefined();
    expect(faixaDe(1)).toBe('normal');

    vi.setSystemTime(AGORA + 20_000);
    act(() => (aoPassar as () => void)());

    expect(faixaDe(1)).toBe('amarelo');
    expect(fetchSimulado.mock.calls).toHaveLength(chamadas);
  });

  it('usa os percentuais da loja', async () => {
    const loja = { ...lojaRecemCriada, faixasAceite: { percentualAmarelo: 50, percentualVermelho: 90 } };
    await abrir([pedidoPainelComPrazo(AGORA, 10, 4 * MIN, numeroDe(1)), pedidoPainelComPrazo(AGORA, 10, 6 * MIN, numeroDe(2)), pedidoPainelComPrazo(AGORA, 10, 9 * MIN, numeroDe(3))], { loja });

    expect([1, 2, 3].map(faixaDe)).toEqual(['normal', 'amarelo', 'vermelho']);
  });

  it('se a loja não abrir, usa as faixas padrão e o Kanban segue funcionando', async () => {
    simularRespostasApi([200, sessaoLojista], [200, { pedidos: [pedidoPainelComPrazo(AGORA, 15, 4 * MIN, numeroDe(1))] }], ...respostasAuxiliaresDoKanban().slice(0, 2), [500, respostaErro('ERRO_INTERNO')]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <ProvedorSom><TelaPedidos /></ProvedorSom>
        </CascaPainel>
      </ProvedorSessao>,
    );

    await screen.findByRole('listitem', { name: 'Pedido #1' });
    await vi.waitFor(() => expect(faixaDe(1)).toBe('amarelo'));
  });

  it('a borda só pulsa para quem aceita movimento (prefers-reduced-motion)', async () => {
    await abrir([pedidoPainelComPrazo(AGORA, 15, 4 * MIN, numeroDe(1))]);

    const classes = cartao(1).className.split(/\s+/u);
    expect(classes).toContain('data-[faixa=amarelo]:motion-safe:animate-pulsar-borda');
    expect(classes.filter((classe) => /(^|:)animate-/u.test(classe) && !classe.includes('motion-safe:'))).toEqual([]);
  });
});

describe('TelaPedidos: cancelamento automático (RF38)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const chegou = { ...pedidoPainelCanceladoAutomaticamente };

  async function abrirEOuvir(...argumentos: Parameters<typeof abrir>) {
    const fetchSimulado = await abrir(...argumentos);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ativar som' }));
    return fetchSimulado;
  }

  it('mostra o aviso até o lojista fechar e toca o som próprio, que não é o bipe do pedido novo', async () => {
    await abrirEOuvir([pedidoPainelNovo], { depois: [[200, { pedidos: [chegou] }]] });

    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: chegou });

    const aviso = screen.getByText('Pedido #40 cancelado automaticamente: a loja não confirmou a tempo.');
    expect(aviso.parentElement).toHaveAttribute('data-falhou', 'false');
    expect(primeirosSons()).toEqual([440]);
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso do pedido #40' }));
    expect(screen.queryByText(/Pedido #40 cancelado automaticamente/u)).toBeNull();
  });

  it('o mesmo pedido não toca o som duas vezes', async () => {
    await abrirEOuvir([pedidoPainelNovo], { depois: [[200, { pedidos: [chegou] }], [200, { pedidos: [chegou] }]] });

    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: chegou });
    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: chegou });

    expect(primeirosSons()).toEqual([440]);
    expect(screen.getAllByText(/Pedido #40 cancelado automaticamente/u)).toHaveLength(1);
  });

  it('com o ícone de som desligado, o aviso aparece e nenhum som toca', async () => {
    await abrirEOuvir([pedidoPainelNovo], { depois: [[200, { pedidos: [chegou] }]] });
    await userEvent.click(screen.getByRole('button', { name: 'Desligar som' }));

    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: chegou });

    expect(screen.getByText(/Pedido #40 cancelado automaticamente/u)).toBeInTheDocument();
    expect(primeirosSons()).toEqual([]);
  });

  it('o pedido sai da coluna pelo pedido:atualizado, como hoje', async () => {
    await abrir([pedidoPainelNovo]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...pedidoPainelNovo, status: 'cancelado', acoes: chegou.acoes } });

    expect(screen.queryByRole('listitem', { name: 'Pedido #12' })).toBeNull();
  });

  it('carga fora do esquema é descartada: sem aviso e sem som', async () => {
    await abrirEOuvir([pedidoPainelNovo], { depois: [...respostasAuxiliaresDoKanban(), [200, { pedidos: [pedidoPainelNovo] }]] });

    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: { numero: 40 } });

    expect(screen.queryByText(/cancelado automaticamente:/u)).toBeNull();
    expect(primeirosSons()).toEqual([]);
  });
});

describe('TelaPedidos: lista "Cancelados automaticamente"', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('o botão fica ao lado de "Estornos de hoje" com a quantidade e abre o modal com a lista de hoje', async () => {
    await abrir([pedidoPainelNovo], { cancelados: [pedidoPainelCanceladoAutomaticamente] });

    const botao = screen.getByRole('button', { name: 'Cancelados automaticamente 1' });
    expect(screen.getByRole('button', { name: 'Estornos de hoje 0' })).toBeInTheDocument();
    await userEvent.click(botao);

    const modal = screen.getByRole('dialog', { name: 'Cancelados automaticamente' });
    expect(within(modal).getByText('#40')).toBeInTheDocument();
    expect(within(modal).getByText('Fábio Reis')).toBeInTheDocument();
    expect(within(modal).getByText('Dinheiro')).toBeInTheDocument();
    expect(within(modal).getByText('R$ 42,00')).toBeInTheDocument();
    expect(within(modal).getByText('Cancelado às 15:30')).toBeInTheDocument();
  });

  it('lista vazia diz que não houve cancelamento hoje', async () => {
    await abrir([pedidoPainelNovo]);

    await userEvent.click(screen.getByRole('button', { name: 'Cancelados automaticamente 0' }));

    expect(within(screen.getByRole('dialog')).getByText('Nenhum cancelamento automático hoje.')).toBeInTheDocument();
  });

  it('se a lista não abrir, o Kanban continua e dá para tentar de novo', async () => {
    simularRespostasApi([200, sessaoLojista], [200, { pedidos: [pedidoPainelNovo] }], [200, { pedidos: [] }], FALHA_DE_REDE, [200, lojaRecemCriada], [200, { pedidos: [pedidoPainelCanceladoAutomaticamente] }]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <ProvedorSom><TelaPedidos /></ProvedorSom>
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelados automaticamente' }));
    expect(await screen.findByText('Não foi possível abrir os cancelados automaticamente de hoje.')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Pedido #12' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Fábio Reis')).toBeInTheDocument();
  });

  it('relê a lista a cada connect e a cada pedido:cancelado_automaticamente', async () => {
    const fetchSimulado = await abrir([pedidoPainelNovo], {
      depois: [
        [200, { pedidos: [] }],
        [200, { pedidos: [] }],
        [200, lojaRecemCriada],
        [200, { pedidos: [pedidoPainelNovo] }],
        [200, { pedidos: [pedidoPainelCanceladoAutomaticamente] }],
      ],
    });

    ultimoSocket().simularConexao();
    await vi.waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(9));
    expect(caminho(fetchSimulado, 6)).toBe('/api/painel/pedidos/cancelados-automaticamente');
    expect(caminho(fetchSimulado, 7)).toBe('/api/painel/loja');
    expect(caminho(fetchSimulado, 8)).toBe('/api/painel/pedidos');

    ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: pedidoPainelCanceladoAutomaticamente });

    expect(await screen.findByRole('button', { name: 'Cancelados automaticamente 1' })).toBeInTheDocument();
    expect(caminho(fetchSimulado, 9)).toBe('/api/painel/pedidos/cancelados-automaticamente');
  });
});
