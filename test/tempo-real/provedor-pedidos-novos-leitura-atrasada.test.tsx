import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ListaPedidosPainel } from '@/contratos';
import { ProvedorPedidosNovos, usePedidosNovos } from '@/tempo-real/provedor-pedidos-novos';

import { pedidoPainelNovo } from '../apoio/pedidos';

/* Uma leitura que termina depois de o provedor largar o canal não mexe mais na lista (S4-5). */

const canal = vi.hoisted(() => ({ atual: undefined as { assinar: (reler: () => void) => () => void } | undefined }));
const leitura = vi.hoisted(() => ({ resolver: undefined as ((lista: ListaPedidosPainel) => void) | undefined }));

vi.mock('@/tempo-real/provedor-tempo-real-painel', () => ({ useCanalPainelCompartilhado: () => canal.atual }));
vi.mock('@/sessao/provedor-sessao', () => ({
  useSessao: () => ({ chamarAutenticado: () => new Promise<ListaPedidosPainel>((resolver) => (leitura.resolver = resolver)) }),
}));

function Contagem() {
  return <p>Novos: {usePedidosNovos()}</p>;
}

const arvore = () => (
  <ProvedorPedidosNovos>
    <Contagem />
  </ProvedorPedidosNovos>
);

describe('ProvedorPedidosNovos: leitura atrasada', () => {
  it('largado o canal, a leitura que ainda estava no ar não muda a lista', async () => {
    canal.atual = { assinar: (reler) => (reler(), () => undefined) };
    const { rerender } = render(arvore());
    expect(screen.getByText('Novos: 0')).toBeVisible();

    canal.atual = undefined;
    rerender(arvore());
    await act(async () => leitura.resolver?.({ pedidos: [pedidoPainelNovo] } as ListaPedidosPainel));

    expect(screen.getByText('Novos: 0')).toBeVisible();
  });
});
