import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { sessaoLojista } from '../../apoio/autenticacao';

const navegacao = vi.hoisted(() => ({ caminho: '/painel' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => navegacao.caminho,
}));

const CHAVE = 'projetolanche:painel:menu-recolhido';
const DESTINOS = ['Início', 'Pedidos', 'Cardápio', 'Loja', 'Entrega', 'Pagamentos', 'Entregadores', 'Cupons', 'Clientes', 'WhatsApp', 'Assinatura', 'Aparência'];

function simularTela(larga: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: larga, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

async function abrirPainel() {
  simularRespostasApi([200, sessaoLojista]);
  const resultado = render(
    <ProvedorSessao>
      <CascaPainel>
        <h1>Conteúdo</h1>
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Conteúdo' });
  return resultado;
}

describe('barra lateral do painel (tablet e desktop)', () => {
  beforeEach(() => {
    configurarBaseApi();
    navegacao.caminho = '/painel';
    simularTela(true);
  });

  it('mostra todos os destinos na ordem de sempre, com a página atual marcada, e mantém a loja sem Perfil nem Sair', async () => {
    await abrirPainel();

    const lateral = screen.getByRole('navigation', { name: 'Painel' });
    const nomes = within(lateral).getAllByRole('link').map((link) => link.textContent);
    expect(nomes).toEqual(DESTINOS);
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Pedidos' })).not.toHaveAttribute('aria-current');
    expect(screen.getByText('Lanche do Zé')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Perfil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abrir menu' })).toBeNull();
    expect(screen.getByRole('img', { name: 'PagMenu' })).toHaveAttribute('src', '/marca/pagmenu-logo.svg');
  });

  it('em /painel/perfil nenhum item da barra lateral fica marcado como página atual', async () => {
    navegacao.caminho = '/painel/perfil';
    await abrirPainel();

    for (const link of within(screen.getByRole('navigation', { name: 'Painel' })).getAllByRole('link')) expect(link).not.toHaveAttribute('aria-current');
  });

  it('recolhe para só os ícones, com nome acessível e dica em cada link, e guarda a preferência', async () => {
    await abrirPainel();
    const botao = screen.getByRole('button', { name: 'Recolher menu' });
    expect(botao).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(botao);

    const expandir = screen.getByRole('button', { name: 'Expandir menu' });
    expect(expandir).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('aside img[src="/marca/pagmenu-icone.svg"]')).not.toBeNull();
    expect(document.querySelector('aside img[src="/marca/pagmenu-logo.svg"]')).toBeNull();
    expect(localStorage.getItem(CHAVE)).toBe('1');
    for (const destino of DESTINOS) {
      expect(screen.getByRole('link', { name: destino })).toBeVisible();
    }
    expect(document.querySelector('[data-dica]')).toBeNull();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 100, height: 40 } as DOMRect);
    await userEvent.hover(screen.getByRole('link', { name: 'Loja' }));
    expect(document.querySelector('[data-dica]')).toHaveTextContent('Loja');
    expect(document.querySelector('[data-dica]')).toHaveStyle({ top: '120px' });
    await userEvent.unhover(screen.getByRole('link', { name: 'Loja' }));
    expect(document.querySelector('[data-dica]')).toBeNull();
    await userEvent.tab();
    act(() => screen.getByRole('link', { name: 'Cupons' }).focus());
    expect(document.querySelector('[data-dica]')).toHaveTextContent('Cupons');
    act(() => screen.getByRole('link', { name: 'Cupons' }).blur());
    expect(document.querySelector('[data-dica]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Perfil' })).toBeNull();

    await userEvent.click(expandir);

    expect(screen.getByRole('button', { name: 'Recolher menu' })).toBeVisible();
    expect(localStorage.getItem(CHAVE)).toBe('0');
    await userEvent.hover(screen.getByRole('link', { name: 'Loja' }));
    expect(document.querySelector('[data-dica]')).toBeNull();
  });

  it('abre recolhida quando a preferência guardada é recolher', async () => {
    localStorage.setItem(CHAVE, '1');
    await abrirPainel();

    expect(screen.getByRole('button', { name: 'Expandir menu' })).toBeVisible();
  });

  it('funciona sem armazenamento do navegador', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await abrirPainel();

    await userEvent.click(screen.getByRole('button', { name: 'Recolher menu' }));

    expect(screen.getByRole('button', { name: 'Expandir menu' })).toBeVisible();
  });
});

describe('barra lateral: botões (R4-17)', () => {
  beforeEach(() => {
    configurarBaseApi();
    navegacao.caminho = '/painel/pedidos';
    simularTela(true);
  });

  it('Recolher menu mostra a mãozinha', async () => {
    await abrirPainel();

    expect(screen.getByRole('button', { name: 'Recolher menu' })).toHaveClass('cursor-pointer');
  });
});

describe('menu do painel no celular', () => {
  beforeEach(() => {
    configurarBaseApi();
    navegacao.caminho = '/painel/pedidos';
    simularTela(false);
  });

  it('a barra de cima fica fixa no topo (R4-17) e os avisos ficam fora dela, no fluxo', async () => {
    await abrirPainel();

    const barra = screen.getByRole('banner');
    expect(barra).toHaveClass('sticky', 'top-0', 'z-40', 'bg-superficie');
    expect(barra).not.toHaveClass('relative');
  });

  it('os botões da barra mostram a mãozinha (R4-17): menu, fechar menu e avatar', async () => {
    await abrirPainel();

    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveClass('cursor-pointer');
    expect(screen.getByRole('button', { name: 'Conta da loja Lanche do Zé' })).toHaveClass('cursor-pointer');
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar menu' })).toHaveClass('cursor-pointer');
  });

  it('mostra só a barra de cima, com hambúrguer, loja e avatar, sem a lista de destinos nem o Sair', async () => {
    await abrirPainel();

    const hamburguer = screen.getByRole('button', { name: 'Abrir menu' });
    expect(hamburguer).toHaveAttribute('aria-expanded', 'false');
    expect(hamburguer).not.toHaveFocus();
    expect(screen.getByText('Lanche do Zé')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Conta da loja Lanche do Zé' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Painel' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Recolher menu' })).toBeNull();
  });

  it('abre a gaveta com todos os destinos e a página atual marcada', async () => {
    await abrirPainel();

    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    const gaveta = screen.getByRole('dialog', { name: 'Menu do painel' });
    expect(within(gaveta).getByRole('img', { name: 'PagMenu' })).toHaveAttribute('src', '/marca/pagmenu-logo.svg');
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'true');
    const nomes = within(gaveta).getAllByRole('link').map((link) => link.textContent);
    expect(nomes).toEqual(['Ver meu cardápio (abre em nova aba)', ...DESTINOS]);
    expect(within(gaveta).getByRole('link', { name: 'Pedidos' })).toHaveAttribute('aria-current', 'page');
    expect(within(gaveta).queryByRole('button', { name: 'Sair' })).toBeNull();
    expect(within(gaveta).queryByRole('link', { name: 'Perfil' })).toBeNull();
    await userEvent.hover(within(gaveta).getByRole('link', { name: 'Loja' }));
    expect(document.querySelector('[data-dica]')).toBeNull();
  });

  it('em /painel/perfil nenhum destino da gaveta fica marcado como página atual', async () => {
    navegacao.caminho = '/painel/perfil';
    await abrirPainel();

    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    const gaveta = screen.getByRole('dialog', { name: 'Menu do painel' });
    for (const link of within(gaveta).getAllByRole('link')) expect(link).not.toHaveAttribute('aria-current');
  });

  it('fecha com Esc e devolve o foco ao botão', async () => {
    await abrirPainel();
    const hamburguer = screen.getByRole('button', { name: 'Abrir menu' });
    await userEvent.click(hamburguer);

    // O navegador fecha o modal com Esc; o jsdom não, então o evento é o mesmo `close`.
    act(() => (screen.getByRole('dialog', { name: 'Menu do painel' }) as HTMLDialogElement).close());

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(hamburguer).toHaveFocus();
    expect(hamburguer).toHaveAttribute('aria-expanded', 'false');
  });

  it('fecha com o toque fora da gaveta', async () => {
    await abrirPainel();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    await userEvent.click(screen.getByRole('dialog', { name: 'Menu do painel' }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('o toque dentro da gaveta não a fecha, e o botão de fechar fecha', async () => {
    await abrirPainel();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    const gaveta = screen.getByRole('dialog', { name: 'Menu do painel' });

    await userEvent.click(within(gaveta).getByRole('navigation', { name: 'Painel' }));
    expect(screen.getByRole('dialog')).toBeVisible();

    await userEvent.click(within(gaveta).getByRole('button', { name: 'Fechar menu' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveFocus();
  });

  it('fecha ao navegar para outra página', async () => {
    const { rerender } = await abrirPainel();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(screen.getByRole('dialog')).toBeVisible();

    navegacao.caminho = '/painel/loja';
    rerender(
      <ProvedorSessao>
        <CascaPainel>
          <h1>Conteúdo</h1>
        </CascaPainel>
      </ProvedorSessao>,
    );

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveFocus();
  });
});
