import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import type { PedidoPainel } from '@/contratos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorPedidosNovos } from '@/tempo-real/provedor-pedidos-novos';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

import { configurarBaseApi } from '../../apoio/api';
import { sessaoLojista } from '../../apoio/autenticacao';
import { pedidoPainelEmPreparo, pedidoPainelNovo } from '../../apoio/pedidos';
import { socketsCriados, ultimoSocket } from '../../apoio/tempo-real';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/painel/loja',
}));

/* O sino da barra de cima (R4-10, S4-10, S4-12): bolinha, lista dos pedidos em Novo e teclado. */

const maisNovo: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c21',
  numero: 21,
  tipo: 'delivery',
  total: 3000,
  criadoEm: '2026-11-21T21:05:00.000Z',
};
const maisAntigo: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c20',
  numero: 20,
  criadoEm: '2026-11-21T20:50:00.000Z',
};

function simularTela(larga: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: larga,
    media: consulta,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

async function abrirPainel(leitura: { pedidos: PedidoPainel[] | null }, larga = true) {
  simularTela(larga);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: URL) => {
      if (new URL(String(url)).pathname === '/api/painel/pedidos') {
        return leitura.pedidos === null ? Response.json({ erro: 'falhou' }, { status: 500 }) : Response.json({ pedidos: leitura.pedidos });
      }
      return Response.json(sessaoLojista);
    }),
  );
  render(
    <ProvedorSessao>
      <ProvedorTempoRealPainel>
        <ProvedorPedidosNovos>
          <CascaPainel>
            <h1>Conteúdo</h1>
          </CascaPainel>
        </ProvedorPedidosNovos>
      </ProvedorTempoRealPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Conteúdo' });
  await vi.waitFor(() => ultimoSocket());
  act(() => ultimoSocket().simularConexao());
}

const sino = (nome: string | RegExp) => screen.findByRole('button', { name: nome });
const evento = (nome: string, pedido: PedidoPainel) => act(() => ultimoSocket().simularEvento(nome, { pedido }));

describe('sino da barra de cima', () => {
  beforeEach(() => {
    configurarBaseApi();
    socketsCriados.length = 0;
  });

  it.each([
    [[], 'Nenhum pedido aguardando aceite'],
    [[maisNovo], '1 pedido aguardando aceite'],
    [[maisNovo, maisAntigo], '2 pedidos aguardando aceite'],
  ])('o nome acessível acompanha a contagem (%j)', async (pedidos, nome) => {
    await abrirPainel({ pedidos });

    const botao = await sino(nome);
    expect(botao.querySelector('[data-bolinha-novos]')?.textContent ?? null).toBe(pedidos.length === 0 ? null : String(pedidos.length));
  });

  it('o sino mostra a mãozinha (R4-17)', async () => {
    await abrirPainel({ pedidos: [maisNovo] });

    expect(await sino('1 pedido aguardando aceite')).toHaveClass('cursor-pointer');
  });

  it('o sino aparece também no celular, ao lado do avatar', async () => {
    await abrirPainel({ pedidos: [maisNovo] }, false);

    expect(await sino('1 pedido aguardando aceite')).toBeVisible();
    expect(screen.getByRole('button', { name: /^Conta da loja/u })).toBeVisible();
  });

  it('a lista traz os pedidos em Novo do mais antigo ao mais novo, com "Novo pedido #N", nome e total, e cada item é um link', async () => {
    await abrirPainel({
      pedidos: [maisNovo, pedidoPainelEmPreparo, maisAntigo],
    });

    const botao = await sino('2 pedidos aguardando aceite');
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(botao);

    expect(botao).toHaveAttribute('aria-expanded', 'true');
    const lista = document.getElementById(botao.getAttribute('aria-controls') as string) as HTMLElement;
    expect(within(lista).getByRole('heading', { name: 'Notificações' })).toBeVisible();
    expect(lista).toHaveAccessibleName('Notificações');
    const itens = within(lista).getAllByRole('link');
    expect(itens.map((item) => item.getAttribute('href'))).toEqual([`/painel/pedidos?pedido=${maisAntigo.id}`, `/painel/pedidos?pedido=${maisNovo.id}`]);
    expect(itens[0]).toHaveTextContent(new RegExp(`Novo pedido #20.*${pedidoPainelNovo.cliente?.nome}.*R\\$\\s58,00`, 'u'));
    expect(itens[1]).toHaveTextContent(/Novo pedido #21.*R\$\s30,00/u);
    expect(within(lista).queryByText(/#13/u)).toBeNull();
    expect(within(lista).queryByText(/lida/u)).toBeNull();
  });

  it('cliente com dados excluídos mostra o texto de exclusão no lugar do nome', async () => {
    await abrirPainel({ pedidos: [{ ...maisAntigo, cliente: null }] });

    await userEvent.click(await sino('1 pedido aguardando aceite'));

    expect(screen.getByRole('link', { name: /Novo pedido #20/u })).toHaveTextContent('Dados do cliente excluídos');
  });

  it('o tempo relativo conta a partir de criadoEm: agora, minutos, horas e relógio adiantado; e se atualiza com a lista aberta', async () => {
    vi.useFakeTimers({
      toFake: ['Date', 'setInterval', 'clearInterval'],
      shouldAdvanceTime: true,
    });
    try {
      const criado = Date.parse(maisAntigo.criadoEm);
      const pedidos = [
        {
          ...maisAntigo,
          id: 'a'.repeat(24),
          numero: 1,
          criadoEm: new Date(criado).toISOString(),
        },
        {
          ...maisAntigo,
          id: 'b'.repeat(24),
          numero: 2,
          criadoEm: new Date(criado + 1000).toISOString(),
        },
        {
          ...maisAntigo,
          id: 'c'.repeat(24),
          numero: 3,
          criadoEm: new Date(criado + 2000).toISOString(),
        },
        {
          ...maisAntigo,
          id: 'd'.repeat(24),
          numero: 4,
          criadoEm: new Date(criado + 3_600_000).toISOString(),
        },
      ];
      vi.setSystemTime(criado + 3_600_000 + 5_000);
      await abrirPainel({ pedidos });
      await userEvent.click(await sino('4 pedidos aguardando aceite'));

      const tempo = (numero: number) =>
        screen
          .getByRole('link', {
            name: new RegExp(`Novo pedido #${numero}(?!\\d)`, 'u'),
          })
          .querySelector('time')?.textContent;
      expect([tempo(1), tempo(4)]).toEqual(['há 1 h', 'agora']);

      act(() => vi.advanceTimersByTime(5 * 60_000));
      expect(tempo(4)).toBe('há 5 min');
      expect(screen.getByRole('link', { name: /Novo pedido #4(?!\d)/u }).querySelector('time')).toHaveAttribute('dateTime', pedidos[3].criadoEm);
    } finally {
      vi.useRealTimers();
    }
  });

  it('sem pedido em Novo a lista diz que não há nenhum', async () => {
    await abrirPainel({ pedidos: [] });

    await userEvent.click(await sino('Nenhum pedido aguardando aceite'));

    expect(screen.getByText('Nenhum pedido aguardando aceite.')).toBeVisible();
    expect(screen.queryByRole('link', { name: /#/u })).toBeNull();
  });

  it('em tempo real: entra com pedido:recebido; sai com aceite, recusa e cancelamento automático; evento repetido não duplica', async () => {
    await abrirPainel({ pedidos: [] });
    await userEvent.click(await sino('Nenhum pedido aguardando aceite'));

    evento('pedido:recebido', maisAntigo);
    evento('pedido:recebido', maisAntigo);
    evento('pedido:recebido', maisNovo);
    evento('pedido:recebido', {
      ...pedidoPainelNovo,
      id: '65f1a2b3c4d5e6f708193c22',
      numero: 22,
      criadoEm: '2026-11-21T21:10:00.000Z',
    });
    await vi.waitFor(() => expect(screen.getAllByRole('link', { name: /^Novo pedido #2\d/u })).toHaveLength(3));

    evento('pedido:atualizado', { ...maisAntigo, status: 'confirmado' });
    evento('pedido:atualizado', { ...maisNovo, status: 'cancelado' });
    evento('pedido:cancelado_automaticamente', {
      ...pedidoPainelNovo,
      id: '65f1a2b3c4d5e6f708193c22',
      numero: 22,
      status: 'cancelado',
    });

    await vi.waitFor(() => expect(screen.getByText('Nenhum pedido aguardando aceite.')).toBeVisible());
  });

  it('falha na leitura: lista vazia e sem aviso, até a próxima leitura', async () => {
    await abrirPainel({ pedidos: null });

    await userEvent.click(await sino('Nenhum pedido aguardando aceite'));

    expect(screen.getByText('Nenhum pedido aguardando aceite.')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Esc fecha e devolve o foco ao sino; clique fora fecha; escolher um pedido fecha a lista', async () => {
    await abrirPainel({ pedidos: [maisNovo] });
    const botao = await sino('1 pedido aguardando aceite');

    await userEvent.click(botao);
    await userEvent.keyboard('{Tab}');
    expect(screen.getByRole('link', { name: /Novo pedido #21/u })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(botao).toHaveFocus();

    await userEvent.click(botao);
    await userEvent.click(screen.getByRole('heading', { level: 1 }));
    expect(botao).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(botao);
    await userEvent.click(screen.getByRole('link', { name: /Novo pedido #21/u }));
    expect(botao).toHaveAttribute('aria-expanded', 'false');
  });

  it('só um aberto por vez com o menu do avatar, por clique e por teclado', async () => {
    await abrirPainel({ pedidos: [maisNovo] });
    const botao = await sino('1 pedido aguardando aceite');
    const avatar = screen.getByRole('button', { name: /^Conta da loja/u });

    await userEvent.click(botao);
    await userEvent.click(avatar);
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(avatar).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(botao);
    expect(avatar).toHaveAttribute('aria-expanded', 'false');

    await userEvent.keyboard('{Tab}{Tab}');
    expect(avatar).toHaveFocus();
    expect(botao).toHaveAttribute('aria-expanded', 'false');
  });

  it('o ícone de Pedidos na navegação não é o sino', async () => {
    await abrirPainel({ pedidos: [maisNovo] });

    const icone = (parte: HTMLElement) => parte.querySelector('svg path')?.getAttribute('d');
    const caminhoDoSino = icone(await sino('1 pedido aguardando aceite'));
    const link = screen.getByRole('link', { name: /^Pedidos/u });

    expect(icone(link)).not.toBe(caminhoDoSino);
    expect(link.querySelector('[data-bolinha-novos]')).toHaveTextContent('1');
  });

  it('visual (R4-12, S4-15): botão de 44 px, divisor escondido entre sino e avatar, traço de 1,75, itens de 44 px e painel de 320 px', async () => {
    await abrirPainel({ pedidos: [maisNovo] });
    const botao = await sino('1 pedido aguardando aceite');

    expect(botao).toHaveClass('size-11');
    expect(botao.querySelector('svg')).toHaveAttribute('stroke-width', '1.75');
    const divisor = botao.closest('header')?.querySelector('span[aria-hidden].w-px');
    expect(divisor).toHaveClass('h-6', 'w-px', 'bg-borda');
    expect(botao.closest('header')).toHaveClass('h-16', 'bg-superficie', 'border-borda');

    await userEvent.click(botao);
    const painel = document.getElementById(botao.getAttribute('aria-controls') as string) as HTMLElement;
    expect(painel).toHaveClass('sm:w-80', 'rounded-xl');
    expect(within(painel).getByRole('link')).toHaveClass('min-h-11');
    expect(screen.getByRole('link', { name: /^Pedidos/u }).querySelector('svg')).toHaveAttribute('stroke-width', '1.8');
  });
});
