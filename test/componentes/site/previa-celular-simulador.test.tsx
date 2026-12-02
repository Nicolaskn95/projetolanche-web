import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CONFIGURACAO_INICIAL, ITENS_SIMULADOR } from '@/componentes/site/dados-simulador';
import { PreviaCelularSimulador } from '@/componentes/site/previa-celular-simulador';

describe('PreviaCelularSimulador', () => {
  it('exibe link, nome, cor predefinida, regras e permite adicionar itens ao carrinho', async () => {
    const usuario = userEvent.setup();
    const aoAdicionarItem = vi.fn();
    const aoLimparCarrinho = vi.fn();

    const { container } = render(
      <PreviaCelularSimulador
        config={CONFIGURACAO_INICIAL}
        totalItens={0}
        totalCentavos={0}
        aoAdicionarItem={aoAdicionarItem}
        aoLimparCarrinho={aoLimparCarrinho}
      />,
    );

    expect(container.querySelector('.previa-cor-cobalto')).toBeInTheDocument();
    expect(screen.getByText('pagmenu.com.br/lanche-do-ze')).toBeInTheDocument();
    expect(screen.getByText('L')).toBeInTheDocument();
    expect(screen.getByText('Lanche do Zé')).toBeInTheDocument();
    expect(screen.getByText('Aberta agora')).toBeInTheDocument();
    expect(screen.getByText('Entrega em 45 min')).toBeInTheDocument();
    expect(screen.getByText(/Mínimo R\$\s*20,00/u)).toBeInTheDocument();
    expect(screen.queryByText(/Ver carrinho/i)).not.toBeInTheDocument();

    const botoesAdicionar = screen.getAllByRole('button', { name: /Adicionar/i });
    await usuario.click(botoesAdicionar[0]);
    expect(aoAdicionarItem).toHaveBeenCalledWith(ITENS_SIMULADOR[0]);
  });

  it('aplica cor customizada, pausa de pedidos, sem mínimo, esgotado e barra do carrinho', async () => {
    const usuario = userEvent.setup();
    const aoLimparCarrinho = vi.fn();

    const { container, rerender } = render(
      <PreviaCelularSimulador
        config={{
          ...CONFIGURACAO_INICIAL,
          corCustomizada: '#228833',
          aberta: false,
          pedidoMinimoCentavos: 0,
          itemEsgotado: true,
        }}
        totalItens={1}
        totalCentavos={2890}
        aoAdicionarItem={vi.fn()}
        aoLimparCarrinho={aoLimparCarrinho}
      />,
    );

    const quadro = container.querySelector('[data-previa-cardapio]');
    expect(quadro).not.toHaveClass('previa-cor-cobalto');
    expect(quadro).toHaveStyle({ '--cor-principal': '#228833' });

    expect(screen.getByText('Pedidos pausados')).toBeInTheDocument();
    expect(screen.getByText('Sem mínimo')).toBeInTheDocument();
    expect(screen.getByText('Esgotado')).toBeInTheDocument();

    for (const botao of screen.getAllByRole('button', { name: /Adicionar/i })) {
      expect(botao).toBeDisabled();
    }

    expect(screen.getByText(/1 item · R\$\s*28,90/u)).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(aoLimparCarrinho).toHaveBeenCalledTimes(1);

    rerender(
      <PreviaCelularSimulador
        config={CONFIGURACAO_INICIAL}
        totalItens={2}
        totalCentavos={4690}
        aoAdicionarItem={vi.fn()}
        aoLimparCarrinho={aoLimparCarrinho}
      />,
    );
    expect(screen.getByText(/2 itens · R\$\s*46,90/u)).toBeInTheDocument();
  });
});
