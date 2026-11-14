import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { QuadroAviso } from '@/componentes/base/quadro-aviso';

describe('QuadroAviso', () => {
  it('mostra o título, o texto e as ações, e recebe o foco ao aparecer', () => {
    render(
      <QuadroAviso titulo="Confira seu e-mail" texto="Enviamos um link.">
        <button type="button">Voltar para entrar</button>
      </QuadroAviso>,
    );

    const quadro = screen.getByRole('region', { name: 'Confira seu e-mail' });
    expect(quadro).toHaveFocus();
    expect(screen.getByRole('heading', { level: 2, name: 'Confira seu e-mail' })).toBeVisible();
    expect(quadro).toHaveTextContent('Enviamos um link.');
    expect(screen.getByRole('button', { name: 'Voltar para entrar' })).toBeVisible();
  });

  it('não entra na ordem do Tab: o teclado vai direto para as ações', async () => {
    render(
      <QuadroAviso titulo="Confira seu e-mail" texto="Enviamos um link.">
        <button type="button">Voltar para entrar</button>
      </QuadroAviso>,
    );
    (document.activeElement as HTMLElement).blur();

    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'Voltar para entrar' })).toHaveFocus();
  });
});
