import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AreaAdmin } from '@/componentes/admin/casca-admin';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { roteadorSimulado } from '../../apoio/navegacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

function renderizarAdmin() {
  return render(
    <AreaAdmin>
      <h1>Conteúdo da administração</h1>
    </AreaAdmin>,
  );
}

describe('AreaAdmin', () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
  });

  it('com sessão de Super Admin renova ao abrir e mostra a navegação e o conteúdo', async () => {
    const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin]);
    renderizarAdmin();

    expect(screen.getByRole('status')).toHaveTextContent('Abrindo a administração…');
    expect(await screen.findByRole('heading', { level: 1, name: 'Conteúdo da administração' })).toBeVisible();
    expect(new URL(chamadaFeita(fetchSimulado, 0).url).pathname).toBe('/api/autenticacao/renovar');
    const navegacao = screen.getByRole('navigation', { name: 'Administração' });
    expect(navegacao).toContainElement(screen.getByRole('link', { name: 'Início' }));
    expect(screen.getByRole('link', { name: 'Lojas' })).toHaveAttribute('href', '/admin/lojas');
    expect(screen.getByRole('link', { name: 'Planos' })).toHaveAttribute('href', '/admin/planos');
    expect(screen.getByRole('link', { name: 'PIX' })).toHaveAttribute('href', '/admin/pix');
    expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/admin/perfil');
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('href', '/admin');
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  it('com a variável do GlitchTip, mostra "Erros" para outra aba, sem chamar o GlitchTip', async () => {
    vi.stubEnv('NEXT_PUBLIC_URL_PAINEL_ERROS', 'https://erros.exemplo');
    const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin]);
    renderizarAdmin();

    const link = await screen.findByRole('link', { name: 'Erros (abre o GlitchTip em outra aba)' });
    expect(link).toHaveAttribute('href', 'https://erros.exemplo');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getAllByRole('link').at(-1)).toBe(link);
    expect(fetchSimulado.mock.calls.some(([endereco]) => String(endereco).includes('erros.exemplo'))).toBe(false);
  });

  it('com a variável vazia, o item "Erros" não aparece', async () => {
    vi.stubEnv('NEXT_PUBLIC_URL_PAINEL_ERROS', '');
    simularRespostasApi([200, sessaoSuperAdmin]);
    renderizarAdmin();

    await screen.findByRole('link', { name: 'PIX' });
    expect(screen.queryByRole('link', { name: /Erros/u })).toBeNull();
  });

  it('sem sessão leva ao login e não mostra o conteúdo', async () => {
    simularRespostasApi([401, respostaErro('SESSAO_INVALIDA')]);
    renderizarAdmin();

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('com sessão de lojista leva ao painel e não mostra o conteúdo', async () => {
    simularRespostasApi([200, sessaoLojista]);
    renderizarAdmin();

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel'));
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('sair encerra a sessão e leva ao login, e trava o botão enquanto sai', async () => {
    const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin], [204]);
    renderizarAdmin();

    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
    expect(new URL(chamadaFeita(fetchSimulado, 1).url).pathname).toBe('/api/autenticacao/sair');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('sem conexão ao abrir avisa, não leva ao login e mantém a espera', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      simularRespostasApi(FALHA_DE_REDE, [200, sessaoSuperAdmin]);
      renderizarAdmin();
      await act(() => vi.advanceTimersByTimeAsync(0));

      expect(screen.getByRole('status', { name: 'Sem conexão' })).toHaveTextContent('A administração continua aberta');
      expect(roteadorSimulado.replace).not.toHaveBeenCalled();

      await act(() => vi.advanceTimersByTimeAsync(2_000));
      expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
      expect(screen.queryByRole('status', { name: 'Sem conexão' })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
