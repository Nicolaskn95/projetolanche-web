import { htmlToMarkdown } from '@affordances/md';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import PaginaInicial from '@/app/page';
import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';

import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe } from '../../apoio/cardapio-publico';

/** O que um agente de IA lê da página (contratos/decisoes/affordances-md.md). */
function emMarkdown(): string {
  return htmlToMarkdown(`<html><body>${document.body.innerHTML}</body></html>`).markdown;
}

describe('cardápio em markdown para agentes', () => {
  it('começa pelo logo e pelo nome da loja e traz a situação dela', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    expect(emMarkdown()).toMatch(/^!\[Logo de Lanche do Zé\]\(\S+\)\n\n# Lanche do Zé\n\nAberta agora\n/u);
  });

  it('traz cada produto com o preço, e o esgotado marcado', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const markdown = emMarkdown();
    expect(markdown).toMatch(/### X-Burguer\n[^#]*\n\s*R\$\s24,90\n/u);
    expect(markdown).toMatch(/R\$\s28,90 Esgotado/u);
  });

  it('deixa de fora os atalhos de categoria, o sinal de adicionar e o carrinho', async () => {
    const usuario = userEvent.setup();
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);
    await usuario.click(within(screen.getByRole('article', { name: 'Refrigerante lata' })).getByRole('button'));
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Adicionar' }));
    await usuario.click(screen.getByRole('button', { name: /^Ver carrinho/u }));

    const markdown = emMarkdown();
    expect(markdown).not.toContain('#categoria-');
    expect(markdown).not.toContain('+');
    expect(markdown).not.toMatch(/carrinho/iu);
  });
});

describe('página inicial em markdown para agentes', () => {
  it('traz o título, o texto e os links de cadastro e de entrada', () => {
    render(<PaginaInicial />);

    const markdown = emMarkdown();
    expect(markdown).toContain(
      '# Seu cardápio digital no link da loja, pedidos organizados na cozinha.',
    );
    expect(markdown).toContain('[Criar a conta da loja](/painel/cadastro)');
    expect(markdown).toContain('[Entrar](/painel/entrar)');
    expect(markdown).toContain('## Como funciona');
    expect(markdown).toContain('## O que a loja ganha');
    expect(markdown).toContain('## Exemplo de cardápio');
    expect(markdown).toContain('## Planos');
  });
});
