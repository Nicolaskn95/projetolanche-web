import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { SimuladorCardapio } from '@/componentes/site/simulador-cardapio';

describe('SimuladorCardapio', () => {
  it('atualiza o cardápio na hora conforme o visitante muda as configurações e monta um pedido', async () => {
    const usuario = userEvent.setup();
    const { container } = render(<SimuladorCardapio />);
    const quadro = container.querySelector<HTMLElement>('[data-previa-cardapio]');
    expect(quadro).not.toBeNull();
    const previa = within(quadro!);

    // Alterar nome da lanchonete reflete no cabeçalho e no link
    const campoNome = screen.getByLabelText('Nome da lanchonete');
    await usuario.clear(campoNome);
    await usuario.type(campoNome, 'Chapa Quente');
    expect(previa.getByText('Chapa Quente')).toBeInTheDocument();
    expect(previa.getByText('pagmenu.com.br/chapa-quente')).toBeInTheDocument();

    // Alterar cor predefinida e cor customizada
    expect(quadro).toHaveClass('previa-cor-cobalto');

    await usuario.click(screen.getByRole('button', { name: 'Cor Rosa Coral' }));
    expect(quadro).toHaveClass('previa-cor-coral');

    fireEvent.change(screen.getByLabelText('Escolher outra cor'), { target: { value: '#15803d' } });
    expect(quadro).toHaveStyle({ '--cor-principal': '#15803d' });

    await usuario.click(screen.getByRole('button', { name: 'Cor Terracota' }));
    expect(quadro).toHaveClass('previa-cor-terracota');

    // Alterar tempo de entrega e pedido mínimo
    // Escolher padrão de fundo (RF35) desenha o fundo do cardápio
    expect(quadro!.querySelector('[class*="fundo-padrao-"]')).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Padrão Círculos' }));
    expect(quadro!.querySelector('.fundo-padrao-circulos')).not.toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Padrão Nenhum' }));
    expect(quadro!.querySelector('[class*="fundo-padrao-"]')).toBeNull();

    // Estilo do cabeçalho (RF36): o simulador não tem foto, a capa usa só a cor da marca
    const cabecalho = () => quadro!.querySelector('header')!;
    expect(cabecalho()).toHaveAttribute('data-estilo-cabecalho', 'toldo');
    await usuario.click(screen.getByRole('button', { name: 'Cartão flutuante' }));
    expect(cabecalho()).toHaveAttribute('data-estilo-cabecalho', 'cartao');
    expect(cabecalho().querySelector('img')).toBeNull();
    expect(cabecalho().querySelector('.size-10')).not.toBeNull();
    expect(previa.getByText('Aberta agora')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Toldo' }));
    expect(cabecalho()).toHaveAttribute('data-estilo-cabecalho', 'toldo');

    await usuario.click(screen.getByRole('button', { name: '30 min' }));
    expect(previa.getByText('Entrega em 30 min')).toBeInTheDocument();

    await usuario.click(screen.getByRole('button', { name: 'Sem mínimo' }));
    expect(previa.getByText('Sem mínimo')).toBeInTheDocument();

    // Marcar item esgotado
    await usuario.click(screen.getByRole('button', { name: /Marcar batata esgotada/i }));
    expect(previa.getByText('Esgotado')).toBeInTheDocument();

    // Adicionar item ao carrinho e limpar
    const botoesAdicionar = previa.getAllByRole('button', { name: 'Adicionar' });
    await usuario.click(botoesAdicionar[0]);
    expect(previa.getByText(/Ver carrinho · 1 item · R\$\s*28,90/u)).toBeInTheDocument();

    await usuario.click(previa.getByRole('button', { name: 'Limpar' }));
    expect(previa.queryByText(/Ver carrinho/i)).not.toBeInTheDocument();

    // Pausar pedidos
    await usuario.click(screen.getByRole('button', { name: /Pausar pedidos/i }));
    expect(previa.getByText('Pedidos pausados')).toBeInTheDocument();
    for (const botao of previa.getAllByRole('button', { name: 'Adicionar' })) {
      expect(botao).toBeDisabled();
    }
  });
});
