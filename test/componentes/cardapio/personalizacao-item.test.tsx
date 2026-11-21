import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';
import type { CardapioPublico, LojaPublica } from '@/contratos';

import { renderizarNaLoja } from '../../apoio/carrinho';
import {
  cardapioLancheDoZe,
  grupoEmbalagem,
  grupoMolhos,
  produtoAcaiSemFrutas,
  produtoMonteSeuLanche,
} from '../../apoio/cardapio-publico';

const cardapio: CardapioPublico = {
  ...cardapioLancheDoZe,
  categorias: [
    ...cardapioLancheDoZe.categorias,
    {
      id: '65f1a2b3c4d5e6f708192a03',
      nome: 'Monte o seu',
      produtos: [
        produtoMonteSeuLanche,
        produtoAcaiSemFrutas,
        { ...produtoMonteSeuLanche, id: '65f1a2b3c4d5e6f708192b06', nome: 'Combo', gruposOpcoes: [grupoMolhos, grupoEmbalagem] },
      ],
    },
  ],
};

function produto(nome: string) {
  return screen.getByRole('article', { name: nome });
}

async function abrir(nome: string, loja: Partial<LojaPublica> = {}) {
  const usuario = userEvent.setup();
  renderizarNaLoja(<CardapioDaLoja cardapio={{ ...cardapio, loja: { ...cardapio.loja, ...loja } }} />);
  await usuario.click(within(produto(nome)).getByRole('button', { name: nome }));
  return { usuario, dialogo: screen.getByRole('dialog', { name: nome }) };
}

function botaoAdicionar() {
  return screen.getByRole('button', { name: 'Adicionar' });
}

function total() {
  return screen.getByRole('status', { name: 'Total do item' });
}

describe('Personalização do item (RF02)', () => {
  it('tocar no produto disponível abre a personalização com os grupos e as opções', async () => {
    const { dialogo } = await abrir('Monte seu lanche');

    expect(within(dialogo).getByRole('heading', { level: 2, name: 'Monte seu lanche' })).toBeVisible();
    expect(within(dialogo).getByText(produtoMonteSeuLanche.descricao)).toBeVisible();
    const pao = within(dialogo).getByRole('group', { name: /^Pão/u });
    expect(pao).toHaveAccessibleName('Pão Escolha 1 Obrigatório');
    const opcoes = within(pao).getAllByRole('radio');
    expect(opcoes).toHaveLength(3);
    expect(opcoes[0]).toHaveAccessibleName('Brioche');
    expect(opcoes[1]).toHaveAccessibleName(/^Australiano \+ R\$\s2,00$/u);
    expect(opcoes[2]).toHaveAccessibleName('Sem glúten Esgotada');
    const adicionais = within(dialogo).getByRole('group', { name: /^Adicionais/u });
    expect(adicionais).toHaveAccessibleName('Adicionais Escolha até 2');
    expect(within(adicionais).getAllByRole('checkbox')).toHaveLength(4);
  });

  it('mostra a foto e a descrição do produto quando ele tem; sem elas, não', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    expect(dialogo.querySelector('img')).toHaveAttribute('src', produtoMonteSeuLanche.fotoUrl);
    expect(within(dialogo).getByText(produtoMonteSeuLanche.descricao).tagName).toBe('P');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }));
    await usuario.click(within(produto('Refrigerante lata')).getByRole('button', { name: 'Refrigerante lata' }));
    const refrigerante = screen.getByRole('dialog', { name: 'Refrigerante lata' });
    expect(refrigerante.querySelector('img')).toBeNull();
    expect(refrigerante.querySelector('header p:empty')).toBeNull();
  });

  it('o botão de adicionar fica desabilitado até o grupo obrigatório ter o mínimo', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    expect(botaoAdicionar()).toBeDisabled();
    expect(botaoAdicionar()).toHaveAccessibleDescription('Falta escolher: Pão.');
    await usuario.click(within(dialogo).getByRole('radio', { name: 'Brioche' }));

    expect(botaoAdicionar()).toBeEnabled();
    expect(botaoAdicionar()).not.toHaveAttribute('aria-describedby');
    expect(within(dialogo).queryByText(/Falta escolher/u)).toBeNull();
    expect(within(dialogo).getByRole('group', { name: /^Pão/u })).toHaveAccessibleName('Pão Escolha 1 Pronto');
  });

  it('com mínimo maior que 1, só habilita ao chegar ao mínimo', async () => {
    const { usuario, dialogo } = await abrir('Combo');

    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Barbecue' }));
    expect(botaoAdicionar()).toBeDisabled();
    expect(botaoAdicionar()).toHaveAccessibleDescription('Falta escolher: Molhos.');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Maionese verde' }));
    expect(botaoAdicionar()).toBeEnabled();
  });

  it('o preço é o base mais os adicionais marcados e muda ao marcar e desmarcar', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    expect(total()).toHaveTextContent('R$ 22,00');
    await usuario.click(within(dialogo).getByRole('radio', { name: /Australiano/u }));
    expect(total()).toHaveTextContent('R$ 24,00');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Bacon/u }));
    expect(total()).toHaveTextContent('R$ 28,00');
    await usuario.click(within(dialogo).getByRole('radio', { name: 'Brioche' }));
    expect(total()).toHaveTextContent('R$ 26,00');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Bacon/u }));
    expect(total()).toHaveTextContent('R$ 22,00');
  });

  it('grupo de uma escolha só troca a escolha', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    await usuario.click(within(dialogo).getByRole('radio', { name: 'Brioche' }));
    await usuario.click(within(dialogo).getByRole('radio', { name: /Australiano/u }));
    expect(within(dialogo).getByRole('radio', { name: 'Brioche' })).not.toBeChecked();
    expect(within(dialogo).getByRole('radio', { name: /Australiano/u })).toBeChecked();
  });

  it('grupo opcional de uma escolha só troca a escolha e deixa desmarcar', async () => {
    const { usuario, dialogo } = await abrir('Combo');
    const embalagem = within(dialogo).getByRole('group', { name: /^Embalagem/u });

    await usuario.click(within(embalagem).getByRole('checkbox', { name: /Caixa/u }));
    await usuario.click(within(embalagem).getByRole('checkbox', { name: 'Papel' }));
    expect(within(embalagem).getByRole('checkbox', { name: /Caixa/u })).not.toBeChecked();
    expect(within(embalagem).getByRole('checkbox', { name: 'Papel' })).toBeChecked();
    await usuario.click(within(embalagem).getByRole('checkbox', { name: 'Papel' }));
    expect(within(embalagem).getByRole('checkbox', { name: 'Papel' })).not.toBeChecked();
  });

  it('não deixa passar do máximo: no limite, as opções livres travam até desmarcar uma', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Bacon/u }));
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Ovo/u }));
    expect(within(dialogo).getByRole('checkbox', { name: /Cheddar/u })).toBeDisabled();
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Cheddar/u }));
    expect(within(dialogo).getByRole('checkbox', { name: /Cheddar/u })).not.toBeChecked();
    expect(within(dialogo).getByRole('checkbox', { name: /Bacon/u })).toBeEnabled();

    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Bacon/u }));
    expect(within(dialogo).getByRole('checkbox', { name: /Cheddar/u })).toBeEnabled();
  });

  it('opção esgotada aparece marcada e não pode ser escolhida', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    const semGluten = within(dialogo).getByRole('radio', { name: /Sem glúten/u });
    expect(semGluten).toBeDisabled();
    expect(within(semGluten.closest('label')!).getByText('Esgotada')).toBeVisible();
    expect(within(dialogo).getByText('Sem glúten')).toHaveClass('line-through');
    expect(within(dialogo).getByText('Brioche')).not.toHaveClass('line-through');
    await usuario.click(semGluten);
    expect(semGluten).not.toBeChecked();
    expect(within(dialogo).getByRole('checkbox', { name: /Picles/u })).toBeDisabled();
  });

  it('adicionar põe o item no carrinho e fecha a personalização (RF03)', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    await usuario.click(within(dialogo).getByRole('radio', { name: 'Brioche' }));
    await usuario.click(botaoAdicionar());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Ver carrinho/u })).toHaveAccessibleName(/^Ver carrinho 1 item R\$\s22,00$/u);
  });

  it('fecha pelo botão de fechar, pelo fundo ou pelo navegador (Esc), e reabre sem as escolhas', async () => {
    const { usuario, dialogo } = await abrir('Monte seu lanche');

    await usuario.click(within(dialogo).getByRole('radio', { name: 'Brioche' }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await usuario.click(within(produto('Monte seu lanche')).getByRole('button'));
    expect(screen.getByRole('radio', { name: 'Brioche' })).not.toBeChecked();
    await usuario.click(screen.getByRole('heading', { level: 2, name: 'Monte seu lanche' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await usuario.click(within(produto('Monte seu lanche')).getByRole('button'));
    fireEvent(screen.getByRole('dialog'), new Event('close'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('abre pelo teclado', async () => {
    const usuario = userEvent.setup();
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapio} />);

    within(produto('Refrigerante lata')).getByRole('button', { name: 'Refrigerante lata' }).focus();
    await usuario.keyboard('{Enter}');

    const dialogo = screen.getByRole('dialog', { name: 'Refrigerante lata' });
    expect(within(dialogo).queryByRole('group')).not.toBeInTheDocument();
    expect(botaoAdicionar()).toBeEnabled();
    expect(total()).toHaveTextContent('R$ 6,00');
  });

  it('produto com grupo obrigatório sem opções suficientes aparece indisponível e sem ação (dúvida 2)', () => {
    renderizarNaLoja(<CardapioDaLoja cardapio={cardapio} />);

    const acai = produto('Açaí com frutas');
    expect(within(acai).getByText('Indisponível')).toBeVisible();
    expect(within(acai).queryByRole('button')).not.toBeInTheDocument();
  });

  describe('com a loja sem receber pedidos (decisão 4 da etapa 1, RF20)', () => {
    it('abre, mostra o mesmo aviso do cardápio e deixa adicionar', async () => {
      const { usuario, dialogo } = await abrir('Monte seu lanche', {
        aberta: false,
        recebendoPedidos: false,
        motivoIndisponibilidade: 'fechada',
        proximaAberturaEm: null,
      });

      const avisoDoCardapio = screen.getAllByRole('status').find((aviso) => !dialogo.contains(aviso));
      expect(within(dialogo).getByText('A loja está fechada agora.')).toBeVisible();
      expect(dialogo).toHaveTextContent(avisoDoCardapio!.textContent!);
      await usuario.click(within(dialogo).getByRole('radio', { name: 'Brioche' }));
      expect(botaoAdicionar()).toBeEnabled();
    });

    it('pausada, avisa mesmo com a loja dentro do horário', async () => {
      const { dialogo } = await abrir('Monte seu lanche', { recebendoPedidos: false, motivoIndisponibilidade: 'pausada' });

      expect(within(dialogo).getByText('A loja não está recebendo pedidos agora.')).toBeVisible();
    });

    it('recebendo pedidos, a personalização não mostra o aviso', async () => {
      const { dialogo } = await abrir('Monte seu lanche', { aberta: false });

      expect(within(dialogo).queryByText(/recebendo pedidos/u)).toBeNull();
    });
  });
});
