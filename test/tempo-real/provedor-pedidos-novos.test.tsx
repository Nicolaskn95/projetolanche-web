import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import type { PedidoPainel } from '@/contratos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorPedidosNovos } from '@/tempo-real/provedor-pedidos-novos';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

import { configurarBaseApi } from '../apoio/api';
import { sessaoLojista } from '../apoio/autenticacao';
import { pedidoPainelEmPreparo, pedidoPainelNovo } from '../apoio/pedidos';
import { socketsCriados, ultimoSocket } from '../apoio/tempo-real';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/painel/loja',
}));

/* O sino do item Pedidos (R4-4, S4-5): a contagem de pedidos em Novo, em qualquer tela, em tempo real. */

const outroNovo: PedidoPainel = { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c21', numero: 21 };

function simularTela(larga: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: larga, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

/** A API responde por rota; `leitura.pedidos` é o que a próxima leitura da lista devolve, ou `null` para falhar. */
function simularApi(leitura: { pedidos: PedidoPainel[] | null }) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: URL) => {
      const caminho = new URL(String(url)).pathname;
      if (caminho === '/api/painel/pedidos') {
        return leitura.pedidos === null ? Response.json({ erro: 'falhou' }, { status: 500 }) : Response.json({ pedidos: leitura.pedidos });
      }
      return Response.json(sessaoLojista);
    }),
  );
}

async function abrirPainel(leitura: { pedidos: PedidoPainel[] | null }, larga = true) {
  simularTela(larga);
  simularApi(leitura);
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
}

const aoConectar = () => act(() => ultimoSocket().simularConexao());
const bolinha = () => document.querySelector('[data-bolinha-novos]');
const linkPedidos = () => screen.getByRole('link', { name: /^Pedidos/u });

async function esperarBolinha(numero: string) {
  await vi.waitFor(() => expect(bolinha()).toHaveTextContent(numero));
}

describe('sino de pedidos em Novo na navegação', () => {
  beforeEach(() => {
    configurarBaseApi();
    socketsCriados.length = 0;
  });

  it('sem pedido em Novo, só o sino: sem bolinha e o nome do link é "Pedidos"', async () => {
    await abrirPainel({ pedidos: [pedidoPainelEmPreparo] });
    aoConectar();

    await vi.waitFor(() => expect(linkPedidos()).toHaveAccessibleName('Pedidos'));
    expect(bolinha()).toBeNull();
  });

  it('a cada connect lê a lista e conta só os pedidos em Novo, com o número na bolinha e o nome no plural', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo, outroNovo, pedidoPainelEmPreparo] });
    aoConectar();

    await esperarBolinha('2');
    expect(bolinha()).toHaveAttribute('aria-hidden', 'true');
    expect(linkPedidos()).toHaveAccessibleName('Pedidos, 2 aguardando aceite');
    expect(screen.getByRole('link', { name: 'Loja' })).toBeVisible();
    // Uma no item Pedidos e outra no sino da barra de cima (R4-10), com a mesma contagem.
    expect([...document.querySelectorAll('[data-bolinha-novos]')].map((b) => b.textContent)).toEqual(['2', '2']);
  });

  it('barra aberta: a bolinha fica à direita do rótulo "Pedidos", fora do ícone, alinhada ao fim do item', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo] });
    aoConectar();

    await esperarBolinha('1');
    const marca = bolinha() as HTMLElement;
    expect(marca).toHaveAttribute('data-bolinha-novos', 'aoLado');
    expect(marca.parentElement).toBe(linkPedidos());
    expect(marca.previousElementSibling).toHaveTextContent('Pedidos');
    expect(marca).toHaveClass('ml-auto');
    expect(marca).not.toHaveClass('absolute');
  });

  it('no singular o nome é "1 aguardando aceite"', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo] });
    aoConectar();

    await esperarBolinha('1');
    expect(linkPedidos()).toHaveAccessibleName('Pedidos, 1 aguardando aceite');
  });

  it('o número cabe inteiro com dois dígitos, sem "9+"', async () => {
    const muitos = Array.from({ length: 12 }, (_, i) => ({ ...pedidoPainelNovo, id: `65f1a2b3c4d5e6f7081940${String(i).padStart(2, '0')}`, numero: 100 + i }));
    await abrirPainel({ pedidos: muitos });
    aoConectar();

    await esperarBolinha('12');
  });

  it('pedido:recebido soma o pedido, e o mesmo evento repetido não conta duas vezes', async () => {
    await abrirPainel({ pedidos: [] });
    aoConectar();

    act(() => ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoPainelNovo }));
    await esperarBolinha('1');
    act(() => ultimoSocket().simularEvento('pedido:recebido', { pedido: pedidoPainelNovo }));
    act(() => ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoPainelNovo }));
    act(() => ultimoSocket().simularEvento('pedido:recebido', { pedido: outroNovo }));

    await esperarBolinha('2');
  });

  it('pedido:atualizado tira o pedido que saiu do Novo e não soma um que nunca esteve lá', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo, outroNovo] });
    aoConectar();
    await esperarBolinha('2');

    act(() => ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...pedidoPainelNovo, status: 'confirmado' } }));
    await esperarBolinha('1');
    act(() => ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoPainelEmPreparo }));

    expect(bolinha()).toHaveTextContent('1');
  });

  it('pedido:atualizado soma o pedido que voltou a Novo (pagamento confirmado)', async () => {
    await abrirPainel({ pedidos: [] });
    aoConectar();

    act(() => ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoPainelNovo }));

    await esperarBolinha('1');
  });

  it('pedido:cancelado_automaticamente tira o pedido; a bolinha some quando zera', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo] });
    aoConectar();
    await esperarBolinha('1');

    act(() => ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: { ...pedidoPainelNovo, status: 'cancelado' } }));

    await vi.waitFor(() => expect(bolinha()).toBeNull());
    expect(linkPedidos()).toHaveAccessibleName('Pedidos');
  });

  it('cancelamento de um pedido que não estava contado não muda nada', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo] });
    aoConectar();
    await esperarBolinha('1');

    act(() => ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: { ...outroNovo, status: 'cancelado' } }));

    expect(bolinha()).toHaveTextContent('1');
  });

  it('um novo connect relê e substitui a contagem', async () => {
    const leitura = { pedidos: [pedidoPainelNovo, outroNovo] as PedidoPainel[] | null };
    await abrirPainel(leitura);
    aoConectar();
    await esperarBolinha('2');

    leitura.pedidos = [outroNovo];
    aoConectar();

    await esperarBolinha('1');
  });

  it('falha na leitura: sem bolinha e sem aviso de erro até a próxima leitura', async () => {
    const leitura = { pedidos: [pedidoPainelNovo] as PedidoPainel[] | null };
    await abrirPainel(leitura);
    aoConectar();
    await esperarBolinha('1');

    leitura.pedidos = null;
    aoConectar();
    await vi.waitFor(() => expect(bolinha()).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();

    leitura.pedidos = [pedidoPainelNovo];
    aoConectar();
    await esperarBolinha('1');
  });

  it('barra recolhida: o nome e a dica mostram a mesma frase', async () => {
    localStorage.setItem('projetolanche:painel:menu-recolhido', '1');
    await abrirPainel({ pedidos: [pedidoPainelNovo, outroNovo] });
    aoConectar();
    await esperarBolinha('2');
    expect(bolinha()).toHaveAttribute('data-bolinha-novos', 'sobre');
    expect(bolinha()).toHaveClass('absolute');
    expect(bolinha()?.parentElement?.parentElement).toBe(linkPedidos());
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 100, height: 40 } as DOMRect);

    await userEvent.hover(linkPedidos());

    expect(document.querySelector('[data-dica]')).toHaveTextContent('Pedidos, 2 aguardando aceite');
    expect(linkPedidos()).toHaveAccessibleName('Pedidos, 2 aguardando aceite');
  });

  it('na gaveta do celular o item Pedidos também mostra a bolinha e o nome com a contagem', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo] }, false);
    aoConectar();
    await userEvent.click(screen.getByRole('button', { name: /^Abrir menu/u }));

    const gaveta = screen.getByRole('dialog', { name: 'Menu do painel' });
    await vi.waitFor(() => expect(within(gaveta).getByRole('link', { name: 'Pedidos, 1 aguardando aceite' })).toBeVisible());
    expect(gaveta.querySelector('[data-bolinha-novos]')).toHaveTextContent('1');
    expect(gaveta.querySelector('[data-bolinha-novos]')).toHaveAttribute('data-bolinha-novos', 'aoLado');
  });

  it('no celular o botão que abre a gaveta mostra a bolinha e o nome com a contagem, no plural e no singular', async () => {
    await abrirPainel({ pedidos: [pedidoPainelNovo, outroNovo] }, false);
    aoConectar();

    const botao = await screen.findByRole('button', { name: 'Abrir menu, 2 pedidos aguardando aceite' });
    expect(botao.querySelector('[data-bolinha-novos]')).toHaveTextContent('2');
    expect(botao.querySelector('[data-bolinha-novos]')).toHaveAttribute('aria-hidden', 'true');
    expect(botao.querySelector('[data-bolinha-novos]')).toHaveAttribute('data-bolinha-novos', 'sobre');

    act(() => ultimoSocket().simularEvento('pedido:cancelado_automaticamente', { pedido: outroNovo }));
    expect(await screen.findByRole('button', { name: 'Abrir menu, 1 pedido aguardando aceite' })).toBeVisible();
  });

  it('no celular sem pedido em Novo o botão não tem bolinha e o nome é "Abrir menu"', async () => {
    await abrirPainel({ pedidos: [pedidoPainelEmPreparo] }, false);
    aoConectar();

    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeVisible());
    expect(bolinha()).toBeNull();
  });

  it('sem o canal compartilhado não há contagem e a navegação funciona', async () => {
    simularTela(true);
    simularApi({ pedidos: [pedidoPainelNovo] });
    render(
      <ProvedorSessao>
        <ProvedorPedidosNovos>
          <CascaPainel>
            <h1>Conteúdo</h1>
          </CascaPainel>
        </ProvedorPedidosNovos>
      </ProvedorSessao>,
    );
    await screen.findByRole('heading', { level: 1, name: 'Conteúdo' });

    expect(bolinha()).toBeNull();
    expect(linkPedidos()).toHaveAccessibleName('Pedidos');
  });
});
