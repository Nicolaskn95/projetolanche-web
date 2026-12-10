import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TelaAparencia } from '@/componentes/painel/aparencia/tela-aparencia';
import { iniciaisDaLoja } from '@/componentes/painel/avatar-loja';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorLojaDoPainel, useEntregarLoja } from '@/componentes/painel/loja-do-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista } from '../../apoio/autenticacao';
import { lojaPreenchida, lojaRecemCriada } from '../../apoio/lojas';
import { roteadorSimulado } from '../../apoio/navegacao';
import { instalarNotificacaoFalsa } from '../../apoio/notificacao';

vi.mock('browser-image-compression', () => ({ default: vi.fn() }));
vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

const LOGO = 'http://armazenamento.teste/logo.webp';

function simularTela(larga: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: larga, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

/** Simula uma tela que salvou a loja (Aparência ou Loja). */
function SalvaLoja({ loja }: { readonly loja: typeof lojaRecemCriada }) {
  const entregar = useEntregarLoja();
  return (
    <button type="button" onClick={() => entregar(loja)}>
      Salvar
    </button>
  );
}

async function abrir(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <ProvedorLojaDoPainel>
        <CascaPainel>
          <h1>Conteúdo</h1>
          <SalvaLoja loja={{ ...lojaRecemCriada, nome: 'Burger Rei', logoUrl: LOGO }} />
        </CascaPainel>
      </ProvedorLojaDoPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Conteúdo' });
  return fetchSimulado;
}

const menuAberto = () => document.getElementById(avatar().getAttribute('aria-controls') as string) as HTMLElement;
const avatar = (nome = 'Lanche do Zé') => screen.getByRole('button', { name: `Conta da loja ${nome}` });

describe('iniciaisDaLoja', () => {
  it.each([
    ['Lanche RC3', 'LR'],
    ['Lanche do Zé', 'LD'],
    ['Pastelaria', 'P'],
    ['  Bar   da   Esquina  ', 'BD'],
    ['água Viva', 'ÁV'],
    ['', ''],
  ])('%j vira %j', (nome, esperado) => {
    expect(iniciaisDaLoja(nome)).toBe(esperado);
  });
});

describe.each([
  ['desktop', true],
  ['celular', false],
])('avatar da loja no %s', (_nome, larga) => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
    simularTela(larga);
  });

  it('mostra as iniciais do nome da sessão enquanto a loja não chega, ou se a leitura falha, sem aviso', async () => {
    await abrir(FALHA_DE_REDE);

    expect(within(avatar()).getByText('LD')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('mostra o logo da loja lida e cai nas iniciais se a imagem falha', async () => {
    await abrir([200, { ...lojaRecemCriada, logoUrl: LOGO }]);

    const imagem = await vi.waitFor(() => {
      const el = avatar().querySelector('img');
      expect(el).not.toBeNull();
      return el as HTMLImageElement;
    });
    expect(imagem).toHaveAttribute('src', LOGO);

    fireEvent.error(imagem);

    expect(avatar().querySelector('img')).toBeNull();
    expect(within(avatar()).getByText('LD')).toBeVisible();
  });

  it('muda na hora quando uma tela entrega a loja salva, com novo nome e logo', async () => {
    await abrir([200, lojaRecemCriada]);

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(avatar('Burger Rei').querySelector('img')).toHaveAttribute('src', LOGO);
    expect(screen.getAllByText('Burger Rei').length).toBeGreaterThan(0);
  });

  it('o menu abre com Perfil e Sair, Perfil leva ao perfil, Esc devolve o foco e clique fora fecha', async () => {
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada]);
    expect(avatar()).toHaveAttribute('aria-expanded', 'false');

    await usuario.click(avatar());

    expect(avatar()).toHaveAttribute('aria-expanded', 'true');
    const menu = menuAberto();
    expect(within(menu).getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/painel/perfil');
    expect(within(menu).getByRole('button', { name: 'Sair' })).toBeVisible();

    await usuario.click(within(menu).getByRole('link', { name: 'Perfil' }));
    expect(avatar()).toHaveAttribute('aria-expanded', 'false');

    await usuario.click(avatar());
    await usuario.keyboard('{Escape}');
    expect(avatar()).toHaveAttribute('aria-expanded', 'false');
    expect(avatar()).toHaveFocus();

    await usuario.click(avatar());
    await usuario.click(screen.getByRole('heading', { level: 1 }));
    expect(avatar()).toHaveAttribute('aria-expanded', 'false');
  });

  it('o menu tem cabeçalho só de texto com o nome da loja e o e-mail da sessão', async () => {
    const usuario = userEvent.setup();
    await abrir([200, { ...lojaRecemCriada, nome: 'Burger Rei' }]);
    const botao = await screen.findByRole('button', { name: 'Conta da loja Burger Rei' });
    await usuario.click(botao);

    const menu = document.getElementById(botao.getAttribute('aria-controls') as string) as HTMLElement;
    expect(within(menu).getByText('Burger Rei')).toBeVisible();
    expect(within(menu).getByText('ze@lanche.com')).toBeVisible();
    expect(within(menu).getAllByRole('link')).toHaveLength(1);
    expect(within(menu).getAllByRole('button')).toHaveLength(1);
  });

  it('visual (R4-13, S4-15): botão de 44 px com setinha escondida do leitor, círculo de 36 px, menu de 224 px e itens de 44 px', async () => {
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada]);

    expect(avatar()).toHaveClass('min-h-11');
    const setinha = avatar().querySelector('svg') as SVGElement;
    expect(setinha).toHaveAttribute('aria-hidden', 'true');
    expect(setinha).toHaveClass('size-4');
    expect(avatar().querySelector('span')).toHaveClass('size-9');

    await usuario.click(avatar());
    const menu = menuAberto();
    expect(menu).toHaveClass('w-56', 'rounded-xl', 'p-1.5');
    expect(within(menu).getByRole('link', { name: 'Perfil' })).toHaveClass('min-h-11', 'rounded-lg');
    const sair = within(menu).getByRole('button', { name: 'Sair' });
    expect(sair).toHaveClass('min-h-11', 'text-erro', 'hover:bg-erro-fundo');
    expect(sair).not.toHaveClass('text-texto');
    expect(menu.querySelector('hr, [aria-hidden="true"].h-px')).not.toBeNull();
  });

  it('mãozinha no avatar e em Sair, e cursor de bloqueio em Sair desabilitado (R4-17, S4-20)', async () => {
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada], [500, respostaErro('ERRO_INTERNO')]);

    expect(avatar()).toHaveClass('cursor-pointer');
    await usuario.click(avatar());
    const sair = within(menuAberto()).getByRole('button', { name: 'Sair' });
    expect(sair).toHaveClass('cursor-pointer', 'disabled:cursor-not-allowed');
  });

  it('Sair mostra "Saindo…" enquanto sai', async () => {
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada], [500, respostaErro('ERRO_INTERNO')]);
    await usuario.click(avatar());

    const menu = menuAberto();
    await usuario.click(within(menu).getByRole('button', { name: 'Sair' }));

    expect(menu).toHaveTextContent('Saindo…');
    expect(within(menu).getByRole('button')).toBeDisabled();
  });

  it('abrir o menu fecha a lista do sino e vice-versa', async () => {
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada]);
    const sino = screen.getByRole('button', { name: /pedido.* aguardando aceite/ });

    await usuario.click(sino);
    expect(sino).toHaveAttribute('aria-expanded', 'true');
    await usuario.click(avatar());
    expect(sino).toHaveAttribute('aria-expanded', 'false');
    expect(avatar()).toHaveAttribute('aria-expanded', 'true');

    await usuario.click(sino);
    expect(avatar()).toHaveAttribute('aria-expanded', 'false');
  });

  it('Tab percorre os itens do menu', async () => {
    instalarNotificacaoFalsa('granted');
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada]);
    await usuario.click(avatar());

    await usuario.tab();
    expect(within(menuAberto()).getByRole('link', { name: 'Perfil' })).toHaveFocus();
    await usuario.tab();
    expect(within(menuAberto()).getByRole('switch', { name: /Notificação de pedido novo/ })).toHaveFocus();
    await usuario.tab();
    expect(within(menuAberto()).getByRole('radio', { name: 'Bipe' })).toHaveFocus();
    await usuario.tab();
    expect(within(menuAberto()).getByRole('button', { name: 'Sair' })).toHaveFocus();
  });

  it('Sair no menu encerra a sessão e leva ao login, mesmo se a API falha', async () => {
    const usuario = userEvent.setup();
    await abrir([200, lojaRecemCriada], [500, respostaErro('ERRO_INTERNO')]);
    await usuario.click(avatar());

    await usuario.click(within(menuAberto()).getByRole('button', { name: 'Sair' }));

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
  });
});

describe('barra de cima por tamanho de tela', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('no desktop a faixa de cima fica fixa no topo, acima do conteúdo da página (R4-17)', async () => {
    simularTela(true);
    await abrir([200, lojaRecemCriada]);

    const faixa = screen.getByRole('banner');
    expect(faixa).toHaveClass('sticky', 'top-0', 'z-40', 'bg-superficie');
    expect(faixa).not.toHaveClass('relative');
  });

  it('no desktop há a faixa de cima com o avatar, e o Sair continua na barra lateral', async () => {
    simularTela(true);
    await abrir([200, lojaRecemCriada]);

    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sair' })).toBeVisible();
  });

  it('no celular o Sair sai da barra de cima e vai para o fim da gaveta', async () => {
    simularTela(false);
    await abrir([200, lojaRecemCriada]);
    expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    const gaveta = screen.getByRole('dialog');
    const botoes = within(gaveta).getAllByRole('button');
    expect(botoes.at(-1)).toHaveAccessibleName('Sair');
  });
});

describe('avatar acompanha o que as telas salvam', () => {
  beforeEach(() => {
    configurarBaseApi();
    simularTela(true);
  });

  function abrirTela(tela: ReactNode, ...respostas: Parameters<typeof simularRespostasApi>) {
    simularRespostasApi([200, sessaoLojista], ...respostas);
    render(
      <ProvedorSessao>
        <ProvedorLojaDoPainel>
          <CascaPainel>{tela}</CascaPainel>
        </ProvedorLojaDoPainel>
      </ProvedorSessao>,
    );
  }

  it('Aparência: a loja salva com logo troca as iniciais pelo logo na hora', async () => {
    abrirTela(<TelaAparencia />, [200, lojaRecemCriada], [200, lojaRecemCriada], [200, { ...lojaRecemCriada, logoUrl: LOGO }]);
    await screen.findByRole('form', { name: 'Cor principal' });
    expect(within(avatar()).getByText('LD')).toBeVisible();

    await userEvent.click(within(screen.getByRole('form', { name: 'Cor principal' })).getByRole('button', { name: 'Salvar cor' }));

    await vi.waitFor(() => expect(avatar().querySelector('img')).toHaveAttribute('src', LOGO));
  });

  it('Loja: salvar a loja com outro nome muda o nome da barra e do avatar', async () => {
    abrirTela(<TelaLoja />, [200, lojaPreenchida], [200, lojaPreenchida], [200, { ...lojaPreenchida, nome: 'Burger Rei', pausada: true }]);
    await screen.findByRole('form', { name: 'Contato e endereço' });

    await userEvent.click(screen.getByRole('button', { name: 'Pausar pedidos' }));

    expect(await screen.findByRole('button', { name: 'Conta da loja Burger Rei' })).toBeVisible();
    expect(within(avatar('Burger Rei')).getByText('BR')).toBeVisible();
    expect(screen.getByText('Burger Rei', { selector: 'aside p' })).toBeVisible();
  });
});
