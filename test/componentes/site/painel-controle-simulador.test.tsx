import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CONFIGURACAO_INICIAL } from '@/componentes/site/dados-simulador';
import { PainelControleSimulador } from '@/componentes/site/painel-controle-simulador';

describe('PainelControleSimulador', () => {
  it('dispara os retornos ao alterar nome, cor, tempo, mínimo, pausa e item esgotado', async () => {
    const usuario = userEvent.setup();
    const aoAlterarNome = vi.fn();
    const aoEscolherCorPreset = vi.fn();
    const aoEscolherCorCustomizada = vi.fn();
    const aoAlternarAberta = vi.fn();
    const aoAlterarTempo = vi.fn();
    const aoAlterarMinimo = vi.fn();
    const aoAlternarEsgotado = vi.fn();
    const aoEscolherPadraoFundo = vi.fn();
    const aoEscolherEstiloCabecalho = vi.fn();

    render(
      <PainelControleSimulador
        config={CONFIGURACAO_INICIAL}
        aoAlterarNome={aoAlterarNome}
        aoEscolherCorPreset={aoEscolherCorPreset}
        aoEscolherCorCustomizada={aoEscolherCorCustomizada}
        aoAlternarAberta={aoAlternarAberta}
        aoAlterarTempo={aoAlterarTempo}
        aoAlterarMinimo={aoAlterarMinimo}
        aoAlternarEsgotado={aoAlternarEsgotado}
        aoEscolherPadraoFundo={aoEscolherPadraoFundo}
        aoEscolherEstiloCabecalho={aoEscolherEstiloCabecalho}
      />,
    );

    const campoNome = screen.getByLabelText('Nome da lanchonete');
    fireEvent.change(campoNome, { target: { value: 'Burger Top' } });
    expect(aoAlterarNome).toHaveBeenCalledWith('Burger Top');

    const botaoCobalto = screen.getByRole('button', { name: 'Cor Azul Cobalto' });
    expect(botaoCobalto).toHaveAttribute('aria-pressed', 'true');
    expect(botaoCobalto).toHaveClass('ring-2');

    const botaoCoral = screen.getByRole('button', { name: 'Cor Rosa Coral' });
    expect(botaoCoral).toHaveAttribute('aria-pressed', 'false');
    expect(botaoCoral).not.toHaveClass('ring-2');
    await usuario.click(botaoCoral);
    expect(aoEscolherCorPreset).toHaveBeenCalledWith('coral');

    const seletorCor = screen.getByLabelText('Escolher outra cor');
    fireEvent.change(seletorCor, { target: { value: '#228833' } });
    expect(aoEscolherCorCustomizada).toHaveBeenCalledWith('#228833');

    const botao45 = screen.getByRole('button', { name: '45 min' });
    const botao30 = screen.getByRole('button', { name: '30 min' });
    expect(botao45).toHaveAttribute('aria-pressed', 'true');
    expect(botao45).toHaveClass('bg-site-cobalto');
    expect(botao30).toHaveAttribute('aria-pressed', 'false');
    expect(botao30).not.toHaveClass('bg-site-cobalto');
    await usuario.click(botao30);
    expect(aoAlterarTempo).toHaveBeenCalledWith(30);

    const botaoMin20 = screen.getByRole('button', { name: /R\$\s*20,00/u });
    const botaoSemMin = screen.getByRole('button', { name: 'Sem mínimo' });
    expect(botaoMin20).toHaveAttribute('aria-pressed', 'true');
    expect(botaoMin20).toHaveClass('bg-site-cobalto');
    expect(botaoSemMin).toHaveAttribute('aria-pressed', 'false');
    expect(botaoSemMin).not.toHaveClass('bg-site-cobalto');
    await usuario.click(botaoSemMin);
    expect(aoAlterarMinimo).toHaveBeenCalledWith(0);

    const botaoPausa = screen.getByRole('button', { name: /Pausar pedidos/i });
    expect(botaoPausa).toHaveAttribute('aria-pressed', 'false');
    expect(botaoPausa).not.toHaveClass('bg-site-cobalto');
    await usuario.click(botaoPausa);
    expect(aoAlternarAberta).toHaveBeenCalledTimes(1);

    await usuario.click(screen.getByRole('button', { name: /Marcar batata esgotada/i }));
    expect(aoAlternarEsgotado).toHaveBeenCalledTimes(1);

    const botaoNenhum = screen.getByRole('button', { name: 'Padrão Nenhum' });
    expect(botaoNenhum).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Padrão Nenhum' }).parentElement).toHaveClass('previa-cor-cobalto');
    const botaoListras = screen.getByRole('button', { name: 'Padrão Listras diagonais' });
    expect(botaoListras).toHaveAttribute('aria-pressed', 'false');
    expect(botaoListras).toHaveClass('fundo-padrao-listras');
    await usuario.click(botaoListras);
    expect(aoEscolherPadraoFundo).toHaveBeenCalledWith('listras');

    expect(screen.getByRole('button', { name: 'Toldo' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Toldo' })).toHaveClass('bg-site-cobalto');
    expect(screen.getByRole('button', { name: 'Compacto fixo' })).not.toHaveClass('bg-site-cobalto');
    const botaoCompacto = screen.getByRole('button', { name: 'Compacto fixo' });
    expect(botaoCompacto).toHaveAttribute('aria-pressed', 'false');
    await usuario.click(botaoCompacto);
    expect(aoEscolherEstiloCabecalho).toHaveBeenCalledWith('compacto');
  });

  it('reflete o estado pausado, cor customizada e item esgotado nos botões', () => {
    render(
      <PainelControleSimulador
        config={{
          ...CONFIGURACAO_INICIAL,
          corCustomizada: '#112233',
          aberta: false,
          itemEsgotado: true,
        }}
        aoAlterarNome={vi.fn()}
        aoEscolherCorPreset={vi.fn()}
        aoEscolherCorCustomizada={vi.fn()}
        aoAlternarAberta={vi.fn()}
        aoAlterarTempo={vi.fn()}
        aoAlterarMinimo={vi.fn()}
        aoAlternarEsgotado={vi.fn()}
        aoEscolherPadraoFundo={vi.fn()}
        aoEscolherEstiloCabecalho={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Cor Azul Cobalto' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByLabelText('Escolher outra cor')).toHaveValue('#112233');
    expect(screen.getByRole('button', { name: 'Padrão Nenhum' }).parentElement).not.toHaveClass('previa-cor-cobalto');
    expect(screen.getByRole('button', { name: 'Padrão Nenhum' }).parentElement).toHaveStyle({ '--cor-principal': '#112233' });
    const botaoPausado = screen.getByRole('button', { name: /Pedidos pausados/i });
    expect(botaoPausado).toHaveAttribute('aria-pressed', 'true');
    expect(botaoPausado).toHaveClass('bg-site-cobalto');
    expect(screen.getByRole('button', { name: /Batata esgotada/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
