import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Botao } from '@/componentes/base/botao';

describe('Botao', () => {
  it('é um botão comum, habilitado, com o rótulo dado', () => {
    render(<Botao>Salvar</Botao>);

    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).toBeEnabled();
    expect(botao).toHaveAttribute('type', 'button');
    expect(botao.querySelector('[data-girador]')).toBeNull();
  });

  it('carregando fica travado e troca o rótulo pelo texto de carregamento', () => {
    render(<Botao textoCarregando="Salvando…">Salvar</Botao>);

    const botao = screen.getByRole('button', { name: 'Salvando…' });
    expect(botao).toBeDisabled();
    expect(botao.querySelector('[data-girador]')).not.toBeNull();
    expect(screen.queryByText('Salvar')).toBeNull();
  });

  it('fica travado quando desabilitado, mesmo sem carregar', () => {
    render(<Botao disabled>Salvar</Botao>);

    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('o primário e o secundário têm aparências diferentes', () => {
    render(
      <>
        <Botao>Primário</Botao>
        <Botao variante="secundario">Secundário</Botao>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Primário' })).toHaveClass('bg-texto');
    expect(screen.getByRole('button', { name: 'Secundário' })).not.toHaveClass('bg-texto');
  });

  it('as variantes da página inicial não levam as cores do tema da plataforma', () => {
    render(
      <>
        <Botao variante="site">Site</Botao>
        <Botao variante="siteContorno" className="bg-site-fundo text-site-texto">
          Contorno
        </Botao>
      </>,
    );

    const site = screen.getByRole('button', { name: 'Site' });
    expect(site).toHaveClass('bg-site-cobalto', 'text-white');
    for (const classe of ['bg-texto', 'text-fundo']) expect(site).not.toHaveClass(classe);
    const contorno = screen.getByRole('button', { name: 'Contorno' });
    expect(contorno).toHaveClass('border', 'bg-site-fundo', 'text-site-texto');
    for (const classe of ['bg-superficie', 'text-texto', 'border-borda']) expect(contorno).not.toHaveClass(classe);
  });
});
