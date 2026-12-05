import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';
import type { CardapioPublico, LojaPublica } from '@/contratos';

import { renderizarNaLoja } from '../../apoio/carrinho';
import {
  cardapioFechadoSemLogo,
  cardapioLancheDoZe,
  cardapioSemCategorias,
} from '../../apoio/cardapio-publico';

function produto(nome: string) {
  return screen.getByRole('article', { name: nome });
}

describe('CardapioDaLoja: padrão de fundo (RF35)', () => {
  function comPadrao(padraoFundo: CardapioPublico['loja']['padraoFundo']): CardapioPublico {
    return { ...cardapioLancheDoZe, loja: { ...cardapioLancheDoZe.loja, padraoFundo } };
  }

  it('aplica a classe do padrão da loja ao fundo da página, sem tocar nos cartões', () => {
    const { container } = renderizarNaLoja(<CardapioDaLoja cardapio={comPadrao('bolinhas')} />);

    const fundo = container.querySelector('.fundo-padrao-bolinhas');
    expect(fundo).not.toBeNull();
    expect(fundo).toContainElement(screen.getByRole('main'));
    expect(screen.getAllByRole('article')[0].closest('[class*="fundo-padrao"]')).toBe(fundo);
    expect(screen.getAllByRole('article')[0].className).not.toContain('fundo-padrao');
  });

  it('padrão nenhum deixa o fundo liso', () => {
    const { container } = renderizarNaLoja(<CardapioDaLoja cardapio={comPadrao('nenhum')} />);

    expect(container.querySelector('[class*="fundo-padrao"]')).toBeNull();
  });
});

describe('CardapioDaLoja (RF01)', () => {
  it('mostra no cabeçalho o nome e o logo da loja', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const cabecalho = screen.getByRole('banner');
    expect(within(cabecalho).getByRole('heading', { level: 1, name: 'Lanche do Zé' })).toBeVisible();
    expect(within(cabecalho).getByRole('img', { name: 'Logo de Lanche do Zé' })).toHaveAttribute(
      'src',
      cardapioLancheDoZe.loja.logoUrl,
    );
  });

  it('sem logo, o cabeçalho não tem imagem', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioFechadoSemLogo} />);

    expect(within(screen.getByRole('banner')).queryByRole('img')).not.toBeInTheDocument();
  });

  it('mostra cada categoria, na ordem da API, com um atalho para ela', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const titulos = screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent);
    expect(titulos).toEqual(['Lanches', 'Bebidas']);
    const atalhos = within(screen.getByRole('navigation', { name: 'Categorias' })).getAllByRole('link');
    expect(atalhos.map((atalho) => [atalho.textContent, atalho.getAttribute('href')])).toEqual([
      ['Lanches', '#categoria-65f1a2b3c4d5e6f708192a01'],
      ['Bebidas', '#categoria-65f1a2b3c4d5e6f708192a02'],
    ]);
    expect(screen.getByRole('region', { name: 'Lanches' })).toHaveAttribute(
      'id',
      'categoria-65f1a2b3c4d5e6f708192a01',
    );
  });

  it('mostra os produtos da categoria com foto, nome, descrição e preço', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const lanches = screen.getByRole('region', { name: 'Lanches' });
    const nomes = within(lanches).getAllByRole('heading', { level: 3 }).map((nome) => nome.textContent);
    expect(nomes).toEqual(['X-Burguer', 'X-Bacon']);
    const xBurguer = produto('X-Burguer');
    expect(within(xBurguer).getByText(cardapioLancheDoZe.categorias[0].produtos[0].descricao)).toBeVisible();
    expect(within(xBurguer).getByText('R$ 24,90')).toBeVisible();
    expect(within(xBurguer).getByRole('img', { name: 'X-Burguer' })).toHaveAttribute(
      'src',
      cardapioLancheDoZe.categorias[0].produtos[0].fotoUrl,
    );
  });

  it('produto sem foto e sem descrição mostra só nome e preço', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const refrigerante = produto('Refrigerante lata');
    expect(within(refrigerante).queryByRole('img')).not.toBeInTheDocument();
    expect(within(refrigerante).getByText('R$ 6,00')).toBeVisible();
    expect(refrigerante.querySelector('p:empty')).toBeNull();
  });

  it('produto esgotado aparece marcado e sem ação de adicionar', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const xBacon = produto('X-Bacon');
    expect(within(xBacon).getByText('Esgotado')).toBeVisible();
    expect(within(xBacon).queryByRole('button')).not.toBeInTheDocument();
    expect(within(produto('X-Burguer')).queryByText('Esgotado')).not.toBeInTheDocument();
  });

  it('o produto esgotado tem o preço riscado e a foto apagada; o disponível, não', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    expect(produto('X-Burguer')).toHaveClass('hover:border-texto-suave');
    expect(produto('X-Bacon')).not.toHaveClass('hover:border-texto-suave');
    expect(within(produto('X-Bacon')).getByText('R$ 28,90')).toHaveClass('line-through');
    expect(within(produto('X-Bacon')).getByRole('img')).toHaveClass('grayscale');
    expect(within(produto('X-Burguer')).getByText('R$ 24,90')).not.toHaveClass('line-through');
    expect(within(produto('X-Burguer')).getByRole('img')).not.toHaveClass('grayscale');
  });

  it('as fotos da primeira categoria carregam já; as demais, ao chegar perto da tela', () => {
    const comFotoNaSegunda = {
      ...cardapioLancheDoZe,
      categorias: [cardapioLancheDoZe.categorias[1], cardapioLancheDoZe.categorias[0]],
    };
    renderizarNaLoja(<CardapioDaLoja cardapio={comFotoNaSegunda} />);

    expect(screen.getByRole('img', { name: 'X-Burguer' })).toHaveAttribute('loading', 'lazy');
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);
    expect(screen.getAllByRole('img', { name: 'X-Burguer' })[1]).toHaveAttribute('loading', 'eager');
  });

  it('loja recebendo pedidos diz que está aberta e não mostra aviso', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    expect(within(screen.getByRole('banner')).getByText('Aberta agora')).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('com aberta: false indica no cabeçalho que a loja está fechada (RF23)', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioFechadoSemLogo} />);

    expect(within(screen.getByRole('banner')).getByText('Fechada agora')).toBeVisible();
  });

  describe('loja que não recebe pedidos (RF20)', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-11-20T15:00:00.000Z'));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    function cardapioIndisponivel(loja: Partial<LojaPublica>): CardapioPublico {
      return { ...cardapioFechadoSemLogo, loja: { ...cardapioFechadoSemLogo.loja, ...loja } };
    }

    it('fechada, mostra o motivo e quando abre, no fuso da loja', () => {
      renderizarNaLoja(<CardapioDaLoja cardapio={cardapioFechadoSemLogo} />);

      expect(screen.getByRole('status')).toHaveTextContent(
        'A loja está fechada agora. Abre hoje às 18:00. Você pode ver o cardápio, mas ela não está recebendo pedidos.',
      );
    });

    it('fechada e sem nenhuma faixa de horário, diz que não há horário definido', () => {
      renderizarNaLoja(<CardapioDaLoja cardapio={cardapioIndisponivel({ proximaAberturaEm: null })} />);

      expect(screen.getByRole('status')).toHaveTextContent(
        'A loja está fechada agora. Ela está sem horário de funcionamento definido. Você pode ver o cardápio, mas ela não está recebendo pedidos.',
      );
    });

    it('bloqueada, mostra o aviso sem horário e sem a causa, e o cardápio continua inteiro (RF33)', () => {
      renderizarNaLoja(
        <CardapioDaLoja
          cardapio={cardapioIndisponivel({ aberta: true, motivoIndisponibilidade: 'bloqueada', proximaAberturaEm: null })}
        />,
      );

      expect(screen.getByRole('status').textContent).toBe('Esta loja não está recebendo pedidos no momento.');
      expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
    });

    it('pausada, diz que a loja não está recebendo pedidos agora, sem horário', () => {
      renderizarNaLoja(
        <CardapioDaLoja
          cardapio={cardapioIndisponivel({ aberta: true, motivoIndisponibilidade: 'pausada', proximaAberturaEm: null })}
        />,
      );

      expect(screen.getByRole('status')).toHaveTextContent(
        'A loja não está recebendo pedidos agora. Você pode ver o cardápio enquanto isso.',
      );
      expect(within(screen.getByRole('banner')).queryByText('Aberta agora')).not.toBeInTheDocument();
      expect(within(screen.getByRole('banner')).getByText('Fechada agora')).toBeVisible();
    });

    it('sem endereço (E2-9), diz que a loja ainda não recebe pedidos, sem horário de abertura', () => {
      renderizarNaLoja(
        <CardapioDaLoja
          cardapio={cardapioIndisponivel({
            endereco: null,
            motivoIndisponibilidade: 'sem_endereco',
            proximaAberturaEm: '2026-11-20T21:00:00.000Z',
          })}
        />,
      );

      expect(screen.getByRole('status')).toHaveTextContent(
        'A loja ainda não está recebendo pedidos. Você pode ver o cardápio enquanto isso.',
      );
      expect(screen.getByRole('status')).not.toHaveTextContent('Abre');
    });

    it('sem motivo informado, usa o aviso da pausa', () => {
      renderizarNaLoja(<CardapioDaLoja cardapio={cardapioIndisponivel({ motivoIndisponibilidade: null })} />);

      expect(screen.getByRole('status')).toHaveTextContent('A loja não está recebendo pedidos agora.');
    });

    it('o aviso segue recebendoPedidos, não aberta', () => {
      renderizarNaLoja(<CardapioDaLoja cardapio={cardapioIndisponivel({ aberta: true })} />);

      expect(screen.getByRole('status')).toHaveTextContent('A loja está fechada agora.');
    });
  });

  describe('pedido mínimo e tempos estimados (RF25)', () => {
    function regras() {
      return screen.queryByRole('list', { name: 'Como a loja atende' });
    }

    it('mostra o pedido mínimo como mínimo para entrega e os dois tempos', () => {
      renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

      const itens = within(regras()!).getAllByRole('listitem').map((item) => item.textContent?.replace(/\s+/gu, ' '));
      expect(itens).toEqual(['Entrega em 45 min', 'Retirada em 20 min', 'Mínimo para entrega R$ 20,00']);
    });

    it('qualquer mínimo acima de zero aparece', () => {
      renderizarNaLoja(<CardapioDaLoja cardapio={{ ...cardapioLancheDoZe, loja: { ...cardapioLancheDoZe.loja, pedidoMinimo: 1 } }} />);

      expect(within(regras()!).getByText('R$ 0,01')).toBeVisible();
    });

    it('pedido mínimo zero e tempo nulo não aparecem', () => {
      const loja = { ...cardapioLancheDoZe.loja, pedidoMinimo: 0, tempoEstimadoRetiradaMinutos: null };
      renderizarNaLoja(<CardapioDaLoja cardapio={{ ...cardapioLancheDoZe, loja }} />);

      const itens = within(regras()!).getAllByRole('listitem').map((item) => item.textContent?.replace(/\s+/gu, ' '));
      expect(itens).toEqual(['Entrega em 45 min']);
    });

    it('sem nenhuma regra informada, não mostra a lista', () => {
      const loja = {
        ...cardapioLancheDoZe.loja,
        pedidoMinimo: 0,
        tempoEstimadoEntregaMinutos: null,
        tempoEstimadoRetiradaMinutos: null,
      };
      renderizarNaLoja(<CardapioDaLoja cardapio={{ ...cardapioLancheDoZe, loja }} />);

      expect(regras()).not.toBeInTheDocument();
    });
  });

  it('com uma só categoria mostra a categoria e o atalho, sem o estado vazio', () => {
    renderizarNaLoja(
      <CardapioDaLoja cardapio={{ ...cardapioLancheDoZe, categorias: [cardapioLancheDoZe.categorias[0]] }} />,
    );

    expect(screen.getByRole('region', { name: 'Lanches' })).toBeVisible();
    const atalhos = within(screen.getByRole('navigation', { name: 'Categorias' })).getAllByRole('link');
    expect(atalhos.map((atalho) => atalho.textContent)).toEqual(['Lanches']);
    expect(screen.queryByText('O cardápio ainda está vazio')).not.toBeInTheDocument();
  });

  it('cardápio sem categorias mostra o estado vazio, sem atalhos', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioSemCategorias} />);

    expect(screen.getByRole('heading', { level: 2, name: 'O cardápio ainda está vazio' })).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
