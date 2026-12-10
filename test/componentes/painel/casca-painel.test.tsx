import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel, useSessaoLojista } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { roteadorSimulado } from '../../apoio/navegacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/** Conteúdo qualquer dentro da casca: o que esta suíte confere é a casca, não o início do painel. */
function Saudacao() {
  return <h1>Olá, {useSessaoLojista().usuario.nome}</h1>;
}

async function abrirSairDoMenu() {
  await userEvent.click(await screen.findByRole('button', { name: 'Conta da loja Lanche do Zé' }));
  return screen.getByRole('button', { name: 'Sair' });
}

function renderizarPainel() {
  return render(
    <ProvedorSessao>
      <CascaPainel>
        <Saudacao />
      </CascaPainel>
    </ProvedorSessao>,
  );
}

describe('CascaPainel', () => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
  });

  it('ao abrir ou recarregar com cookie válido mantém a sessão e mostra o painel da loja', async () => {
    simularRespostasApi([200, sessaoLojista]);
    renderizarPainel();

    expect(screen.getByRole('status')).toHaveTextContent('Abrindo o painel…');
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Zé' })).toBeVisible();
    expect(screen.getByText('Lanche do Zé', { selector: 'aside p' })).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  it('reserva o espaço da barra fixa ao rolar até um alvo (R4-17), só enquanto o painel está aberto', async () => {
    simularRespostasApi([200, sessaoLojista]);
    const { unmount } = renderizarPainel();
    await screen.findByRole('heading', { level: 1, name: 'Olá, Zé' });

    const regra = () => [...document.querySelectorAll('style')].map((estilo) => estilo.textContent).join('');
    expect(regra()).toContain('html{scroll-padding-top:5.5rem}');
    unmount();
    expect(regra()).not.toContain('scroll-padding-top');
  });

  it('mostra o aviso do som no alto do conteúdo, em qualquer tela, até o lojista escolher', async () => {
    simularRespostasApi([200, sessaoLojista]);
    renderizarPainel();
    await screen.findByRole('heading', { level: 1, name: 'Olá, Zé' });
    expect(screen.getByText('Ative o som para ouvir um alerta a cada pedido novo.')).toBeVisible();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Agora não' }));

    expect(screen.queryByText('Ative o som para ouvir um alerta a cada pedido novo.')).toBeNull();
  });

  it('o menu do lojista não ganha o item "Erros", mesmo com a variável do GlitchTip', async () => {
    vi.stubEnv('NEXT_PUBLIC_URL_PAINEL_ERROS', 'https://erros.exemplo');
    simularRespostasApi([200, sessaoLojista]);
    renderizarPainel();

    await screen.findByRole('heading', { level: 1, name: 'Olá, Zé' });
    expect(screen.queryByRole('link', { name: /Erros/u })).toBeNull();
    vi.unstubAllEnvs();
  });

  it('sem sessão leva ao login e não mostra o conteúdo do painel', async () => {
    simularRespostasApi([401, respostaErro('SESSAO_INVALIDA')]);
    renderizarPainel();

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('com sessão de Super Admin leva à administração', async () => {
    simularRespostasApi([200, sessaoSuperAdmin]);
    renderizarPainel();

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/admin'));
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('marca a página atual na navegação e leva ao cardápio da loja', async () => {
    simularRespostasApi([200, sessaoLojista]);
    renderizarPainel();

    const navegacao = await screen.findByRole('navigation', { name: 'Painel' });
    expect(navegacao).toContainElement(screen.getByRole('link', { name: 'Início' }));
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Pedidos' })).toHaveAttribute('href', '/painel/pedidos');
    expect(screen.getByRole('link', { name: 'Cardápio' })).toHaveAttribute('href', '/painel/cardapio');
    expect(screen.getByRole('link', { name: 'Loja' })).toHaveAttribute('href', '/painel/loja');
    expect(screen.getByRole('link', { name: 'Loja' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Entrega' })).toHaveAttribute('href', '/painel/entrega');
    expect(screen.getByRole('link', { name: 'Pagamentos' })).toHaveAttribute('href', '/painel/pagamentos');
    expect(screen.getByRole('link', { name: 'Entregadores' })).toHaveAttribute('href', '/painel/entregadores');
    expect(screen.getByRole('link', { name: 'Cupons' })).toHaveAttribute('href', '/painel/cupons');
    expect(screen.getByRole('link', { name: 'Clientes' })).toHaveAttribute('href', '/painel/clientes');
    expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', '/painel/whatsapp');
    expect(screen.getByRole('link', { name: 'Assinatura' })).toHaveAttribute('href', '/painel/assinatura');
    expect(screen.getByRole('link', { name: 'Aparência' })).toHaveAttribute('href', '/painel/aparencia');
    expect(screen.queryByRole('link', { name: 'Perfil' })).toBeNull();
    const cardapio = screen.getByRole('link', { name: 'Ver meu cardápio (abre em nova aba)' });
    expect(cardapio).toHaveAttribute('href', '/lanche-do-ze');
    expect(cardapio).toHaveAttribute('target', '_blank');
  });

  it.each([
    ['a API confirma', [204] as const],
    ['a API falha', [500, respostaErro('ERRO_INTERNO')] as const],
  ])('sair encerra a sessão e leva ao login quando %s', async (_caso, respostaSair) => {
    const fetchSimulado = simularRespostasApi([200, sessaoLojista], respostaSair);
    renderizarPainel();

    await userEvent.click(await abrirSairDoMenu());

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
    expect(new URL(chamadaFeita(fetchSimulado, 1).url).pathname).toBe('/api/autenticacao/sair');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('trava o botão de sair enquanto a saída acontece', async () => {
    simularRespostasApi([200, sessaoLojista]);
    let responder: (resposta: Response) => void = () => undefined;
    renderizarPainel();
    const sair = await abrirSairDoMenu();
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (responder = r))));

    await userEvent.click(sair);

    expect(screen.getByRole('button', { name: 'Saindo…' })).toBeDisabled();
    responder(new Response(null, { status: 204 }));
    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
  });

  it('useSessaoLojista fora da casca diz o que falta', () => {
    function Tela() {
      useSessaoLojista();
      return null;
    }
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Tela />)).toThrow('CascaPainel');
  });

  describe('sem conexão na renovação da sessão', () => {
    const avancar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    const avisoSemConexao = () => screen.queryByRole('status', { name: 'Sem conexão' });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('ao abrir sem conexão avisa, não leva ao login e abre o painel quando a conexão volta', async () => {
      simularRespostasApi(FALHA_DE_REDE, [200, sessaoLojista]);
      renderizarPainel();
      await avancar(0);

      expect(avisoSemConexao()).toHaveTextContent('Tentando reconectar');
      expect(screen.getByText('Abrindo o painel…')).toBeVisible();
      expect(roteadorSimulado.replace).not.toHaveBeenCalled();

      await avancar(2_000);

      expect(screen.getByRole('heading', { level: 1, name: 'Olá, Zé' })).toBeVisible();
      expect(avisoSemConexao()).toBeNull();
    });

    it('com o painel aberto, a renovação sem conexão mantém a tela e mostra o aviso até reconectar', async () => {
      simularRespostasApi([200, sessaoLojista], [503, respostaErro('ERRO_INTERNO')], [200, sessaoLojista]);
      renderizarPainel();
      await avancar(0);
      expect(avisoSemConexao()).toBeNull();

      await avancar(840_000);

      expect(avisoSemConexao()).toBeVisible();
      expect(screen.getByRole('heading', { level: 1, name: 'Olá, Zé' })).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'Conta da loja Lanche do Zé' }));
      expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
      expect(roteadorSimulado.replace).not.toHaveBeenCalled();

      await avancar(2_000);

      expect(avisoSemConexao()).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: 'Olá, Zé' })).toBeVisible();
    });
  });
});
