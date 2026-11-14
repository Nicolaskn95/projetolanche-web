import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PaginaRedefinirSenha from '@/app/painel/(acesso)/redefinir-senha/page';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

async function abrir(parametros: Record<string, string | string[] | undefined>) {
  render(await PaginaRedefinirSenha({ params: Promise.resolve({}), searchParams: Promise.resolve(parametros) }));
}

describe('página /painel/redefinir-senha', () => {
  it('com ?token= mostra o formulário da nova senha', async () => {
    await abrir({ token: 'token-do-link' });

    expect(screen.getByRole('heading', { level: 1, name: 'Criar uma senha nova' })).toBeVisible();
    expect(screen.getByLabelText('Nova senha')).toBeVisible();
  });

  it('sem ?token= mostra o link inválido', async () => {
    await abrir({});

    expect(screen.getByRole('region', { name: 'Este link não vale mais' })).toBeVisible();
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument();
  });
});
