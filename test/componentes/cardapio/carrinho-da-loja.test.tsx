import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';
import { ProvedorCarrinho } from '@/carrinho/provedor-carrinho';
import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';
import { MAXIMO_ITENS_POR_PEDIDO, type CardapioPublico } from '@/contratos';

import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe, grupoPao, produtoMonteSeuLanche, produtoRefrigerante } from '../../apoio/cardapio-publico';

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';

const cardapio: CardapioPublico = {
  ...cardapioLancheDoZe,
  categorias: [...cardapioLancheDoZe.categorias, { id: '65f1a2b3c4d5e6f708192a03', nome: 'Monte o seu', produtos: [produtoMonteSeuLanche] }],
};

function abrirCardapio(slug = 'lanche-do-ze') {
  const usuario = userEvent.setup();
  const tela = renderizarNaLoja(<CardapioDaLoja cardapio={cardapio} />, slug);
  return { usuario, tela };
}

async function adicionar(usuario: ReturnType<typeof userEvent.setup>, nome: string, opcoes: readonly RegExp[] = []) {
  await usuario.click(within(screen.getByRole('article', { name: nome })).getByRole('button', { name: nome }));
  const dialogo = screen.getByRole('dialog', { name: nome });
  for (const opcao of opcoes) {
    await usuario.click(within(dialogo).getByLabelText(opcao));
  }
  await usuario.click(within(dialogo).getByRole('button', { name: 'Adicionar' }));
}

function barra() {
  return screen.getByRole('button', { name: /^Ver carrinho/u });
}

async function abrirCarrinho(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(barra());
  return screen.getByRole('dialog', { name: 'Seu carrinho' });
}

function linhaNoCarrinho(carrinho: HTMLElement, nome: string) {
  return within(carrinho).getByRole('article', { name: nome });
}

function subtotal(carrinho: HTMLElement) {
  return within(carrinho).getByRole('status', { name: 'Subtotal' });
}

function guardar(slug: string, itens: ReturnType<typeof linhaDoItem>[]) {
  localStorage.setItem(`projetolanche:carrinho:${slug}`, JSON.stringify({ ...novoCarrinho(CHAVE), itens }));
}

describe('carrinho no cardápio (RF03)', () => {
  it('no servidor não há aparelho: o HTML sai sem o carrinho, que aparece depois da hidratação', () => {
    guardar('lanche-do-ze', [linhaDoItem(produtoRefrigerante, {}, 'refri')]);

    const html = renderToString(
      <ProvedorCarrinho slug="lanche-do-ze">
        <CardapioDaLoja cardapio={cardapio} />
      </ProvedorCarrinho>,
    );

    expect(html).toContain('Refrigerante lata');
    expect(html).not.toContain('Ver carrinho');
  });

  it('sem itens, não mostra o carrinho', () => {
    abrirCardapio();

    expect(screen.queryByRole('button', { name: /^Ver carrinho/u })).toBeNull();
  });

  it('o item entra com as opções escolhidas e o preço da linha soma os adicionais (RF02)', async () => {
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Monte seu lanche', [/Australiano/u, /Bacon/u]);

    expect(barra()).toHaveAccessibleName(/^Ver carrinho 1 item R\$\s28,00$/u);
    const carrinho = await abrirCarrinho(usuario);
    const linha = linhaNoCarrinho(carrinho, 'Monte seu lanche');
    expect(within(linha).getByText('Australiano, Bacon')).toBeVisible();
    expect(within(linha).getByText(/^R\$\s28,00$/u)).toBeVisible();
    expect(subtotal(carrinho)).toHaveTextContent('R$ 28,00');
  });

  it('produto sem opções não mostra a linha de opções', async () => {
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Refrigerante lata');

    const linha = linhaNoCarrinho(await abrirCarrinho(usuario), 'Refrigerante lata');
    expect(linha.querySelectorAll('p')).toHaveLength(1);
  });

  it('alterar a quantidade atualiza o total da linha, o subtotal e a barra', async () => {
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Refrigerante lata');
    await adicionar(usuario, 'Monte seu lanche', [/Brioche/u]);
    const carrinho = await abrirCarrinho(usuario);
    const refri = linhaNoCarrinho(carrinho, 'Refrigerante lata');

    expect(subtotal(carrinho)).toHaveTextContent('R$ 28,00');
    await usuario.click(within(refri).getByRole('button', { name: 'Aumentar quantidade' }));
    await usuario.click(within(refri).getByRole('button', { name: 'Aumentar quantidade' }));

    expect(within(refri).getByRole('status')).toHaveTextContent('3');
    expect(within(refri).getByText(/^R\$\s18,00$/u)).toBeVisible();
    expect(subtotal(carrinho)).toHaveTextContent('R$ 40,00');
    expect(barra()).toHaveAccessibleName(/^Ver carrinho 4 itens R\$\s40,00$/u);
    await usuario.click(within(refri).getByRole('button', { name: 'Diminuir quantidade' }));
    expect(subtotal(carrinho)).toHaveTextContent('R$ 34,00');
  });

  it('a quantidade não desce de 1 nem passa de 99', async () => {
    guardar('lanche-do-ze', [
      linhaDoItem(produtoRefrigerante, {}, 'um'),
      { ...linhaDoItem(produtoMonteSeuLanche, { [grupoPao.id]: [grupoPao.opcoes[0].id] }, 'muitos'), quantidade: 99 },
    ]);
    const { usuario } = abrirCardapio();
    const carrinho = await abrirCarrinho(usuario);
    const um = linhaNoCarrinho(carrinho, 'Refrigerante lata');
    const muitos = linhaNoCarrinho(carrinho, 'Monte seu lanche');

    expect(within(um).getByRole('button', { name: 'Diminuir quantidade' })).toBeDisabled();
    expect(within(um).getByRole('button', { name: 'Aumentar quantidade' })).toBeEnabled();
    expect(within(muitos).getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled();
    expect(within(muitos).getByRole('button', { name: 'Diminuir quantidade' })).toBeEnabled();
  });

  it('guarda a observação de cada item', async () => {
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Monte seu lanche', [/Brioche/u]);
    const carrinho = await abrirCarrinho(usuario);
    const linha = linhaNoCarrinho(carrinho, 'Monte seu lanche');
    const observacao = within(linha).getByRole('textbox', { name: 'Observação' });
    expect(within(linha).getByText('Brioche')).toBeVisible();

    await usuario.type(observacao, 'tirar picles');

    expect(observacao).toHaveValue('tirar picles');
    expect(observacao).toHaveAttribute('maxlength', '140');
    expect(localStorage.getItem('projetolanche:carrinho:lanche-do-ze')).toContain('"observacao":"tirar picles"');
  });

  it('remove o item; sem itens, a folha diz que está vazio e volta ao cardápio', async () => {
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Refrigerante lata');
    await adicionar(usuario, 'Monte seu lanche', [/Brioche/u]);
    const carrinho = await abrirCarrinho(usuario);

    await usuario.click(within(carrinho).getByRole('button', { name: 'Remover Refrigerante lata' }));
    expect(within(carrinho).queryByRole('article', { name: 'Refrigerante lata' })).toBeNull();
    expect(subtotal(carrinho)).toHaveTextContent('R$ 22,00');

    await usuario.click(within(carrinho).getByRole('button', { name: 'Remover Monte seu lanche' }));
    expect(within(carrinho).getByText(/Seu carrinho está vazio/u)).toBeVisible();
    expect(within(carrinho).queryByRole('status', { name: 'Subtotal' })).toBeNull();
    expect(within(carrinho).queryByRole('link', { name: 'Fechar pedido' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Ver carrinho/u })).toBeNull();
    await usuario.click(within(carrinho).getByRole('button', { name: 'Voltar ao cardápio' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('com itens, a folha leva ao checkout da loja', async () => {
    const usuario = userEvent.setup();
    const naOutraLoja = { ...cardapio, loja: { ...cardapio.loja, slug: 'pastel-da-ana' } };
    renderizarNaLoja(<CardapioDaLoja cardapio={naOutraLoja} />, 'pastel-da-ana');
    await adicionar(usuario, 'Refrigerante lata');

    const carrinho = await abrirCarrinho(usuario);

    expect(within(carrinho).getByRole('link', { name: 'Fechar pedido' })).toHaveAttribute('href', '/pastel-da-ana/checkout');
  });

  it('a folha do carrinho fecha pelo botão de fechar e abre de novo pela barra', async () => {
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Refrigerante lata');
    const carrinho = await abrirCarrinho(usuario);

    await usuario.click(within(carrinho).getByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(barra()).toBeVisible();
    expect(await abrirCarrinho(usuario)).toBeVisible();
  });

  it('o carrinho continua lá ao recarregar a página', async () => {
    const { usuario, tela } = abrirCardapio();
    await adicionar(usuario, 'Monte seu lanche', [/Brioche/u, /Ovo/u]);
    tela.unmount();

    abrirCardapio();

    expect(barra()).toHaveAccessibleName(/^Ver carrinho 1 item R\$\s24,50$/u);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('dois slugs têm carrinhos separados', async () => {
    const { usuario, tela } = abrirCardapio('lanche-do-ze');
    await adicionar(usuario, 'Refrigerante lata');
    tela.unmount();

    const outra = abrirCardapio('pastel-da-ana');
    expect(screen.queryByRole('button', { name: /^Ver carrinho/u })).toBeNull();
    outra.tela.unmount();

    abrirCardapio('lanche-do-ze');
    expect(barra()).toHaveAccessibleName(/^Ver carrinho 1 item R\$\s6,00$/u);
  });

  it('com o armazenamento do navegador falhando, o carrinho funciona em memória', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    const { usuario } = abrirCardapio();
    await adicionar(usuario, 'Refrigerante lata');
    const carrinho = await abrirCarrinho(usuario);

    await usuario.click(within(linhaNoCarrinho(carrinho, 'Refrigerante lata')).getByRole('button', { name: 'Aumentar quantidade' }));

    expect(subtotal(carrinho)).toHaveTextContent('R$ 12,00');
  });

  it('com o carrinho cheio, adicionar fica desabilitado e diz por quê', async () => {
    guardar(
      'lanche-do-ze',
      Array.from({ length: MAXIMO_ITENS_POR_PEDIDO }, (_, i) => linhaDoItem(produtoRefrigerante, {}, `l${i}`)),
    );
    const { usuario } = abrirCardapio();
    await usuario.click(within(screen.getByRole('article', { name: 'Refrigerante lata' })).getByRole('button', { name: 'Refrigerante lata' }));

    const adicionarItem = screen.getByRole('button', { name: 'Adicionar' });
    expect(adicionarItem).toBeDisabled();
    expect(adicionarItem).toHaveAccessibleDescription('O carrinho já tem 50 itens, o máximo de um pedido.');
  });

  it('sem a variação obrigatória o item não entra no carrinho (RF02)', async () => {
    const { usuario } = abrirCardapio();
    await usuario.click(within(screen.getByRole('article', { name: 'Monte seu lanche' })).getByRole('button', { name: 'Monte seu lanche' }));
    const dialogo = screen.getByRole('dialog', { name: 'Monte seu lanche' });

    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Bacon/u }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Adicionar' }));

    expect(screen.getByRole('dialog', { name: 'Monte seu lanche' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ver carrinho/u })).toBeNull();
  });
});
