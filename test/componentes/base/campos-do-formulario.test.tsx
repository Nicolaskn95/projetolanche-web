import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CampoSelecao } from '@/componentes/base/campo-selecao';
import { CampoTextoLongo } from '@/componentes/base/campo-texto-longo';

describe('CampoTextoLongo', () => {
  it('é uma caixa de texto com o nome, a dica e o erro ligados, marcada como inválida', () => {
    render(<CampoTextoLongo rotulo="Descrição" nome="descricao" dica="Até 500." erro="Longa demais." />);

    const campo = screen.getByRole('textbox', { name: 'Descrição' });
    expect(campo.tagName).toBe('TEXTAREA');
    expect(campo).toHaveAttribute('name', 'descricao');
    expect(campo).toHaveAccessibleDescription('Até 500. Longa demais.');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
  });

  it('sem dica nem erro não aponta descrição', () => {
    render(<CampoTextoLongo rotulo="Descrição" nome="descricao" />);

    expect(screen.getByRole('textbox', { name: 'Descrição' })).not.toHaveAttribute('aria-describedby');
  });
});

describe('CampoSelecao', () => {
  it('lista as opções e liga o erro ao campo', () => {
    render(
      <CampoSelecao rotulo="Categoria" nome="categoriaId" erro="Escolha uma." defaultValue="b">
        <option value="a">Lanches</option>
        <option value="b">Bebidas</option>
      </CampoSelecao>,
    );

    const campo = screen.getByRole('combobox', { name: 'Categoria' });
    expect(campo).toHaveAttribute('name', 'categoriaId');
    expect(campo).toHaveValue('b');
    expect(campo).toHaveAccessibleDescription('Escolha uma.');
    expect(screen.getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['Lanches', 'Bebidas']);
  });
});
