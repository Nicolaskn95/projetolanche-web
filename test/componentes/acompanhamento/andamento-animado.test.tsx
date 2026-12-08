import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SituacaoDoPedido } from '@/componentes/acompanhamento/situacao-do-pedido';
import type { PedidoPublico, StatusPedido } from '@/contratos';

import { pedidoCriado } from '../../apoio/pedidos';

/* Andamento do pedido (R4-5): a linha entre etapas feitas fica na cor principal e anda quando o status muda. */

const noStatus = (status: StatusPedido): PedidoPublico => ({ ...pedidoCriado, status, tipo: 'retirada' });

function simularMovimento(reduzido: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: reduzido && consulta === '(prefers-reduced-motion: reduce)',
  }));
}

const linhas = () => within(screen.getByRole('list', { name: 'Andamento do pedido' })).getAllByTestId('linha-do-caminho');
const preenchidas = () => linhas().map((linha) => linha.dataset.preenchida === 'sim');
const animadas = () => linhas().map((linha) => linha.querySelector('.linha-enchendo') !== null);
const atrasos = () => linhas().map((linha) => (linha.querySelector('.linha-enchendo') as HTMLElement | null)?.style.animationDelay);
const marcadorAtual = () => document.querySelector('[aria-current="step"] [data-marcador]') as HTMLElement;

describe('SituacaoDoPedido: caminho do pedido', () => {
  it('preenche só as linhas que saem de uma etapa feita', () => {
    render(<SituacaoDoPedido pedido={noStatus('em_preparo')} />);

    expect(preenchidas()).toEqual([true, true, false, false]);
  });

  it('no começo do caminho nenhuma linha está preenchida', () => {
    render(<SituacaoDoPedido pedido={noStatus('novo')} />);

    expect(preenchidas()).toEqual([false, false, false, false]);
  });

  it('ao abrir a página nada anima', () => {
    simularMovimento(false);
    render(<SituacaoDoPedido pedido={noStatus('em_preparo')} />);

    expect(animadas()).toEqual([false, false, false, false]);
    expect(marcadorAtual()).not.toHaveClass('marcador-novo');
  });

  it('quando o status avança uma etapa, anima só a linha nova e destaca o marcador novo', () => {
    simularMovimento(false);
    const { rerender } = render(<SituacaoDoPedido pedido={noStatus('novo')} />);

    rerender(<SituacaoDoPedido pedido={noStatus('confirmado')} />);

    expect(preenchidas()).toEqual([true, false, false, false]);
    expect(animadas()).toEqual([true, false, false, false]);
    expect(atrasos()[0]).toBe('0ms');
    expect(marcadorAtual()).toHaveClass('marcador-novo');
    expect(marcadorAtual().style.animationDelay).toBe('600ms');
  });

  it('pulando etapas, as linhas enchem em sequência e o marcador vem por último', () => {
    simularMovimento(false);
    const { rerender } = render(<SituacaoDoPedido pedido={noStatus('confirmado')} />);

    rerender(<SituacaoDoPedido pedido={noStatus('pronto_para_retirada')} />);

    expect(animadas()).toEqual([false, true, true, false]);
    expect(atrasos()).toEqual([undefined, '0ms', '600ms', undefined]);
    expect(marcadorAtual().style.animationDelay).toBe('1200ms');
  });

  it('uma nova mudança troca a sequência da anterior', () => {
    simularMovimento(false);
    const { rerender } = render(<SituacaoDoPedido pedido={noStatus('novo')} />);
    rerender(<SituacaoDoPedido pedido={noStatus('confirmado')} />);

    rerender(<SituacaoDoPedido pedido={noStatus('em_preparo')} />);

    expect(animadas()).toEqual([false, true, false, false]);
  });

  it('sem suporte a matchMedia também não anima', () => {
    const { rerender } = render(<SituacaoDoPedido pedido={noStatus('novo')} />);

    rerender(<SituacaoDoPedido pedido={noStatus('confirmado')} />);

    expect(animadas()).toEqual([false, false, false, false]);
  });

  it('com movimento reduzido o estado novo aparece direto, sem animação', () => {
    simularMovimento(true);
    const { rerender } = render(<SituacaoDoPedido pedido={noStatus('novo')} />);

    rerender(<SituacaoDoPedido pedido={noStatus('pronto_para_retirada')} />);

    expect(preenchidas()).toEqual([true, true, true, false]);
    expect(animadas()).toEqual([false, false, false, false]);
    expect(marcadorAtual()).not.toHaveClass('marcador-novo');
  });

  it('o anúncio do status continua no aria-live e a animação fica escondida do leitor de tela', () => {
    simularMovimento(false);
    const { rerender } = render(<SituacaoDoPedido pedido={noStatus('novo')} />);
    rerender(<SituacaoDoPedido pedido={noStatus('confirmado')} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Confirmado' }).parentElement).toHaveAttribute('aria-live', 'polite');
    expect(linhas()[0]).toHaveAttribute('aria-hidden', 'true');
  });

  it('recusado ou cancelado não tem caminho', () => {
    render(<SituacaoDoPedido pedido={noStatus('cancelado')} />);

    expect(screen.queryByRole('list', { name: 'Andamento do pedido' })).toBeNull();
  });
});
