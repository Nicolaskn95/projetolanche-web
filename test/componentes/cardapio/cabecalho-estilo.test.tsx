import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';
import { ESTILOS_CABECALHO, type CardapioPublico } from '@/contratos';

import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe } from '../../apoio/cardapio-publico';

const URL_CAPA = 'http://imagens.teste/projetolanche/loja/capa/a.webp';

function comEstilo(
  estiloCabecalho: CardapioPublico['loja']['estiloCabecalho'],
  capaUrl: string | null = null,
): CardapioPublico {
  return { ...cardapioLancheDoZe, loja: { ...cardapioLancheDoZe.loja, estiloCabecalho, capaUrl } };
}

const cabecalho = () => screen.getByRole('banner');
const fotoCapa = () => cabecalho().querySelector(`img[src="${URL_CAPA}"]`);

describe('CardapioDaLoja: estilo do cabeçalho (RF36)', () => {
  it.each(ESTILOS_CABECALHO)('o estilo %s mostra o nome, a situação e o logo da loja', (estilo) => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo(estilo)} />);

    expect(cabecalho()).toHaveAttribute('data-estilo-cabecalho', estilo);
    expect(within(cabecalho()).getByRole('heading', { level: 1, name: 'Lanche do Zé' })).toBeInTheDocument();
    expect(within(cabecalho()).getByText('Aberta agora')).toBeInTheDocument();
    expect(within(cabecalho()).getByRole('img', { name: 'Logo de Lanche do Zé' })).toBeInTheDocument();
  });

  it('toldo continua o padrão: faixa com a borda de toldo, sem foto', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('toldo', URL_CAPA)} />);

    expect(cabecalho()).toHaveClass('borda-toldo');
    expect(fotoCapa()).toBeNull();
  });

  it.each(['capa', 'cartao', 'parallax'] as const)('%s mostra a foto de capa quando a loja tem uma', (estilo) => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo(estilo, URL_CAPA)} />);

    expect(fotoCapa()).not.toBeNull();
  });

  it.each(['capa', 'cartao', 'parallax'] as const)('%s sem foto usa a cor da loja e o padrão de fundo', (estilo) => {
    const cardapio = comEstilo(estilo);
    renderizarNaLoja(
      <CardapioDaLoja cardapio={{ ...cardapio, loja: { ...cardapio.loja, padraoFundo: 'bolinhas' } }} />,
    );

    expect(fotoCapa()).toBeNull();
    expect(cabecalho().querySelector('.bg-principal')).not.toBeNull();
    expect(cabecalho().querySelector('.fundo-padrao-bolinhas')).not.toBeNull();
  });

  it('com foto de capa não desenha o padrão de fundo sobre ela', () => {
    const cardapio = comEstilo('capa', URL_CAPA);
    renderizarNaLoja(
      <CardapioDaLoja cardapio={{ ...cardapio, loja: { ...cardapio.loja, padraoFundo: 'bolinhas' } }} />,
    );

    expect(cabecalho().querySelector('[class*="fundo-padrao"]')).toBeNull();
  });

  it('compacto fica fixo no topo e empurra os atalhos das categorias para baixo dele', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('compacto')} />);

    expect(cabecalho()).toHaveClass('sticky', 'top-0');
    expect(screen.getByRole('navigation', { name: 'Categorias' })).toHaveClass('top-14');
  });

  it('nos outros estilos o cabeçalho rola com a página e os atalhos ficam no topo', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('capa', URL_CAPA)} />);

    expect(cabecalho()).not.toHaveClass('sticky');
    expect(screen.getByRole('navigation', { name: 'Categorias' })).toHaveClass('top-0');
  });

  it('parallax anima só a foto, e escurece a base dela para o texto continuar legível', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('parallax', URL_CAPA)} />);

    expect(fotoCapa()).toHaveClass('capa-parallax');
    expect(cabecalho().querySelector('[data-escurecimento]')).not.toBeNull();
  });

  it('sem logo, o nome e a situação continuam no cabeçalho', () => {
    const cardapio = comEstilo('cartao', URL_CAPA);
    renderizarNaLoja(
      <CardapioDaLoja cardapio={{ ...cardapio, loja: { ...cardapio.loja, logoUrl: null } }} />,
    );

    expect(within(cabecalho()).queryByRole('img', { name: /Logo/ })).toBeNull();
    expect(within(cabecalho()).getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('parallax com foto escreve em branco sobre ela; sem foto usa o contraste da cor da loja', () => {
    const { unmount } = renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('parallax', URL_CAPA)} />);
    expect(within(cabecalho()).getByRole('heading', { level: 1 }).parentElement!.parentElement).toHaveClass('text-white');
    unmount();

    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('parallax')} />);
    expect(within(cabecalho()).getByRole('heading', { level: 1 }).parentElement!.parentElement).not.toHaveClass('text-white');
  });

  it('o cartão no cardápio tem logo maior que o da miniatura', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={comEstilo('cartao')} />);

    expect(within(cabecalho()).getByRole('img', { name: /Logo/ }).closest('div')).toHaveClass('size-16');
  });
});
