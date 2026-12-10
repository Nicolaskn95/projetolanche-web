import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../../../apoio/api';
import { sessaoLojista } from '../../../apoio/autenticacao';
import { roteadorSimulado } from '../../../apoio/navegacao';
import { pedidoPainelEmPreparo, pedidoPainelNovo, respostasAuxiliaresDoKanban } from '../../../apoio/pedidos';
import { ultimoSocket } from '../../../apoio/tempo-real';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Abrir um pedido pela lista do sino (S4-13): `?pedido=<id>` leva o foco ao cartão e sai da URL. */

async function abrir(larga: boolean, pedidoAbrir: string | undefined) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: larga, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }));
  simularRespostasApi([200, sessaoLojista], [200, { pedidos: [pedidoPainelNovo, pedidoPainelEmPreparo] }], ...respostasAuxiliaresDoKanban());
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaPedidos pedidoAbrir={pedidoAbrir} />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Pedidos' });
  await vi.waitFor(() => ultimoSocket());
}

const cartao = (numero: number) => screen.findByRole('listitem', { name: `Pedido #${numero}` });

describe('TelaPedidos: abrir pedido pela lista do sino', () => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockClear();
  });

  it('na tela larga o foco vai ao cartão do pedido e o parâmetro sai da URL', async () => {
    await abrir(true, pedidoPainelEmPreparo.id);

    await vi.waitFor(async () => expect(await cartao(13)).toHaveFocus());
    expect(roteadorSimulado.replace).toHaveBeenCalledExactlyOnceWith('/painel/pedidos');
  });

  it('no celular abre antes a aba da coluna do pedido e dá foco ao cartão', async () => {
    await abrir(false, pedidoPainelEmPreparo.id);

    await vi.waitFor(async () => expect(await cartao(13)).toHaveFocus());
    expect(screen.getByRole('tab', { name: /^Em Preparo/u })).toHaveAttribute('aria-selected', 'true');
    expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/pedidos');
  });

  it('pedido que já não está no quadro: só o Kanban abre, sem foco em cartão, e o parâmetro sai da URL', async () => {
    await abrir(true, '65f1a2b3c4d5e6f708190000');

    expect(roteadorSimulado.replace).toHaveBeenCalledExactlyOnceWith('/painel/pedidos');
    expect(await cartao(12)).not.toHaveFocus();
    expect(await cartao(13)).not.toHaveFocus();
  });

  it('sem o parâmetro nada é focado nem redirecionado', async () => {
    await abrir(true, undefined);

    expect(await cartao(12)).not.toHaveFocus();
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });
});
