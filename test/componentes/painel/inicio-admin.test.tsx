import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { InicioAdmin } from '@/componentes/admin/inicio-admin';

describe('InicioAdmin', () => {
  it('oferece os atalhos para Lojas e Planos', () => {
    render(<InicioAdmin />);

    expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
    expect(screen.getByRole('link', { name: /Lojas/u })).toHaveAttribute('href', '/admin/lojas');
    expect(screen.getByRole('link', { name: /Planos/u })).toHaveAttribute('href', '/admin/planos');
  });
});
