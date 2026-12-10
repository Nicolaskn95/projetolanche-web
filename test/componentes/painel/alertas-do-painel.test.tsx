import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import type { PedidoPainel } from '@/contratos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

import { configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { sessaoLojista } from '../../apoio/autenticacao';
import { roteadorSimulado } from '../../apoio/navegacao';
import { instalarNotificacaoFalsa, NotificacaoFalsa } from '../../apoio/notificacao';
import { ContextoAudioFalso } from '../../apoio/audio';
import { pedidoPainelNovo } from '../../apoio/pedidos';
import { ultimoSocket } from '../../apoio/tempo-real';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('browser-image-compression', () => ({ default: vi.fn() }));

/* Alertas de pedido novo em qualquer tela do painel (R4-18, R4-19, R4-23, S4-22 a S4-24), sem som nem notificação de verdade. */

const CHAVE_SOM = 'projetolanche:painel:som';
const CHAVE_NOTIFICACAO = 'projetolanche:painel:notificacao';

const pedido: PedidoPainel = { ...pedidoPainelNovo, id: '65f1a2b3c4d5e6f708193c20', numero: 20, cliente: { nome: 'Diego Ramos', whatsapp: '11955554444' } };
const outroPedido: PedidoPainel = { ...pedido, id: '65f1a2b3c4d5e6f708193c21', numero: 21 };

function simularTela(larga: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: larga, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

/** Abre o painel numa tela que não é a de Pedidos. */
async function abrir() {
  simularRespostasApi([200, sessaoLojista]);
  render(
    <ProvedorSessao>
      <ProvedorTempoRealPainel>
        <CascaPainel>
          <h1>Cardápio</h1>
        </CascaPainel>
      </ProvedorTempoRealPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Cardápio' });
  await vi.waitFor(() => ultimoSocket());
}

const chegou = (carga: PedidoPainel = pedido) => ultimoSocket().simularEvento('pedido:recebido', { pedido: carga });
const som = (): unknown => JSON.parse(localStorage.getItem(CHAVE_SOM) ?? 'null');
const sonsTocados = () => ContextoAudioFalso.criados.flatMap((contexto) => contexto.sons.map(({ frequencia }) => frequencia));
const avatar = () => screen.getByRole('button', { name: /^Conta da loja/ });
const interruptor = () => screen.getByRole('switch', { name: /Notificação de pedido novo/ });
const radio = (nome: string) => screen.getByRole('radio', { name: nome });

async function abrirMenu() {
  const usuario = userEvent.setup();
  await usuario.click(avatar());
  return usuario;
}

beforeEach(() => {
  configurarBaseApi();
  simularTela(true);
  instalarNotificacaoFalsa('granted');
  roteadorSimulado.push.mockReset();
});

describe('som de pedido novo fora da tela de Pedidos (R4-23, S4-24)', () => {
  it('com o som ligado toca o som escolhido uma vez por evento, mesmo fora da tela de Pedidos', async () => {
    localStorage.setItem(CHAVE_SOM, JSON.stringify({ escolhido: true, ligado: true, som: 'sino' }));
    await abrir();
    await userEvent.setup().click(document.body);

    chegou();

    expect(sonsTocados()).toEqual([1320, 2640]);
    chegou(outroPedido);
    expect(sonsTocados()).toHaveLength(4);
  });

  it('com o som desligado ou antes da escolha, nada toca; outros eventos não tocam', async () => {
    await abrir();
    chegou();
    expect(sonsTocados()).toEqual([]);

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: { ...pedido, status: 'confirmado' } });
    expect(sonsTocados()).toEqual([]);
  });
});

describe('notificação do sistema (R4-18, S4-22)', () => {
  beforeEach(() => localStorage.setItem(CHAVE_NOTIFICACAO, JSON.stringify({ ligada: true })));

  it('mostra "Novo pedido #N" com o nome do cliente, tag do pedido e o ícone, só isso', async () => {
    await abrir();

    chegou();

    expect(NotificacaoFalsa.criadas).toHaveLength(1);
    expect(NotificacaoFalsa.criadas[0].titulo).toBe('Novo pedido #20');
    expect(NotificacaoFalsa.criadas[0].opcoes).toEqual({ body: 'Diego Ramos', tag: pedido.id, icon: '/marca/pagmenu-icone-192.png' });
  });

  it('cliente excluído mostra o texto de dados excluídos; evento repetido do mesmo pedido não repete', async () => {
    await abrir();

    chegou({ ...pedido, cliente: null });
    chegou({ ...pedido, cliente: null });

    expect(NotificacaoFalsa.criadas).toHaveLength(1);
    expect(NotificacaoFalsa.criadas[0].opcoes.body).toBe('Dados do cliente excluídos');
    chegou(outroPedido);
    expect(NotificacaoFalsa.criadas).toHaveLength(2);
  });

  it('funciona com o som desligado e outros eventos não notificam', async () => {
    await abrir();

    ultimoSocket().simularEvento('pedido:atualizado', { pedido });
    expect(NotificacaoFalsa.criadas).toHaveLength(0);
    chegou();

    expect(sonsTocados()).toEqual([]);
    expect(NotificacaoFalsa.criadas).toHaveLength(1);
  });

  it('o clique foca a aba, abre o pedido e fecha a notificação', async () => {
    const focar = vi.spyOn(window, 'focus').mockImplementation(() => undefined);
    await abrir();
    chegou();

    NotificacaoFalsa.criadas[0].onclick?.();

    expect(focar).toHaveBeenCalled();
    expect(roteadorSimulado.push).toHaveBeenCalledWith(`/painel/pedidos?pedido=${pedido.id}`);
    expect(NotificacaoFalsa.criadas[0].fechada).toBe(true);
  });

  it('desligada (o padrão) não notifica', async () => {
    localStorage.removeItem(CHAVE_NOTIFICACAO);
    await abrir();
    chegou();
    expect(NotificacaoFalsa.criadas).toHaveLength(0);
  });

  it('permissão revogada depois de ligada: nada é mostrado e o menu diz que está bloqueada', async () => {
    await abrir();
    NotificacaoFalsa.permission = 'denied';

    chegou();
    await abrirMenu();

    expect(NotificacaoFalsa.criadas).toHaveLength(0);
    expect(interruptor()).toBeDisabled();
    expect(screen.getByText('Bloqueada no navegador. Libere nas configurações do site.')).toBeVisible();
  });

  it('erro ao criar é engolido e dali em diante o menu diz que o navegador não mostra notificações', async () => {
    await abrir();
    NotificacaoFalsa.falharAoCriar = true;

    chegou();
    chegou(outroPedido);
    await abrirMenu();

    expect(interruptor()).toBeDisabled();
    expect(screen.getByText('Este navegador não mostra notificações.')).toBeVisible();
  });
});

describe('interruptor da notificação no menu do avatar (S4-23)', () => {
  it('permitida: liga e desliga sem pedir a permissão, lembra, e aria-checked acompanha', async () => {
    await abrir();
    const usuario = await abrirMenu();
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Desligada')).toBeVisible();

    await usuario.click(interruptor());
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Ligada')).toBeVisible();
    expect(JSON.parse(localStorage.getItem(CHAVE_NOTIFICACAO) as string)).toEqual({ ligada: true });
    expect(NotificacaoFalsa.pedidosDePermissao).toBe(0);

    await usuario.click(interruptor());
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(JSON.parse(localStorage.getItem(CHAVE_NOTIFICACAO) as string)).toEqual({ ligada: false });
  });

  it('o menu continua aberto e a preferência fica lembrada ao reabrir o painel', async () => {
    localStorage.setItem(CHAVE_NOTIFICACAO, JSON.stringify({ ligada: true }));
    await abrir();
    await abrirMenu();

    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(avatar()).toHaveAttribute('aria-expanded', 'true');
  });

  it('ainda não decidida: pede a permissão no clique; concedida, liga', async () => {
    instalarNotificacaoFalsa('default');
    await abrir();
    const usuario = await abrirMenu();

    await usuario.click(interruptor());

    expect(NotificacaoFalsa.pedidosDePermissao).toBe(1);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
  });

  it.each(['denied', 'default'] as const)('ainda não decidida: se o lojista responde %s, fica desligada', async (resposta) => {
    instalarNotificacaoFalsa('default');
    NotificacaoFalsa.respostaDoPedido = resposta;
    await abrir();
    const usuario = await abrirMenu();

    await usuario.click(interruptor());

    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(JSON.parse(localStorage.getItem(CHAVE_NOTIFICACAO) as string)).toEqual({ ligada: false });
    if (resposta === 'denied') {
      expect(interruptor()).toBeDisabled();
    }
  });

  it('bloqueada no navegador: desabilitado, com a explicação', async () => {
    instalarNotificacaoFalsa('denied');
    await abrir();
    await abrirMenu();

    expect(interruptor()).toBeDisabled();
    expect(screen.getByText('Bloqueada no navegador. Libere nas configurações do site.')).toBeVisible();
  });

  it('fora de contexto seguro: desabilitado, como sem a API', async () => {
    vi.stubGlobal('isSecureContext', false);
    await abrir();
    await abrirMenu();

    expect(interruptor()).toBeDisabled();
  });

  it('o trilho do interruptor mostra a bolinha à direita só quando ligada', async () => {
    await abrir();
    const usuario = await abrirMenu();
    const bolinha = () => interruptor().querySelector('[aria-hidden] > span') as HTMLElement;
    expect(bolinha()).not.toHaveClass('translate-x-4');

    await usuario.click(interruptor());

    expect(bolinha()).toHaveClass('translate-x-4');
  });

  it('sem a API de notificações: desabilitado, com o texto de que não mostra', async () => {
    vi.stubGlobal('Notification', undefined);
    await abrir();
    await abrirMenu();

    expect(interruptor()).toBeDisabled();
    expect(screen.getByText('Este navegador não mostra notificações.')).toBeVisible();
  });

  it('a permissão é relida ao abrir o menu (mudada nas configurações do navegador)', async () => {
    instalarNotificacaoFalsa('denied');
    await abrir();
    const usuario = await abrirMenu();
    expect(interruptor()).toBeDisabled();
    await usuario.keyboard('{Escape}');

    NotificacaoFalsa.permission = 'granted';
    await usuario.click(avatar());

    expect(interruptor()).toBeEnabled();
  });

  it('o armazenamento falhando não derruba o interruptor', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await abrir();
    const usuario = await abrirMenu();

    await usuario.click(interruptor());

    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    vi.restoreAllMocks();
  });
});

describe('escolha do som no menu do avatar (R4-19, S4-23)', () => {
  it('três rádios, "Bipe" marcado por padrão; escolher grava, toca a prévia, não fecha o menu e não muda o som ligado', async () => {
    await abrir();
    const usuario = await abrirMenu();
    const grupo = screen.getByRole('radiogroup', { name: 'Som do pedido novo' });
    expect(within(grupo).getAllByRole('radio').map((item) => item.getAttribute('aria-label') ?? item.textContent)).toEqual(['Bipe', 'Campainha', 'Sino']);
    expect(radio('Bipe')).toBeChecked();
    const pontos = () => screen.getAllByRole('radio').map((item) => item.querySelector('[aria-hidden] > span') !== null);
    expect(pontos()).toEqual([true, false, false]);

    await usuario.click(radio('Sino'));
    expect(pontos()).toEqual([false, false, true]);

    expect(radio('Sino')).toBeChecked();
    expect(som()).toEqual({ escolhido: false, ligado: false, som: 'sino' });
    expect(sonsTocados()).toEqual([1320, 2640]);
    expect(avatar()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Ative o som no aviso do alto da tela.')).toBeVisible();
  });

  it('com a escolha feita e o som desligado, a dica manda ligar pelo ícone da tela de Pedidos e a prévia toca assim mesmo', async () => {
    localStorage.setItem(CHAVE_SOM, JSON.stringify({ escolhido: true, ligado: false, som: 'bipe' }));
    await abrir();
    const usuario = await abrirMenu();

    await usuario.click(radio('Campainha'));

    expect(screen.getByText('Som desligado. Ligue pelo ícone de som da tela de Pedidos.')).toBeVisible();
    expect(sonsTocados()).toEqual([1050, 1050, 1050, 1050]);
    expect(som()).toEqual({ escolhido: true, ligado: false, som: 'campainha' });
    chegou();
    expect(sonsTocados()).toHaveLength(4);
  });

  it('som ligado: sem dica, e o pedido novo toca o som escolhido', async () => {
    localStorage.setItem(CHAVE_SOM, JSON.stringify({ escolhido: true, ligado: true, som: 'bipe' }));
    await abrir();
    const usuario = await abrirMenu();

    await usuario.click(radio('Campainha'));

    expect(screen.queryByText(/Som desligado|Ative o som/)).toBeNull();
    chegou();
    expect(sonsTocados()).toHaveLength(8);
  });

  it('o som antigo (sem o campo) vale Bipe e o aviso não volta', async () => {
    localStorage.setItem(CHAVE_SOM, JSON.stringify({ escolhido: true, ligado: true }));
    await abrir();
    await abrirMenu();

    expect(radio('Bipe')).toBeChecked();
    expect(screen.queryByText('Ative o som para ouvir um alerta a cada pedido novo.')).toBeNull();
  });

  it('valor de som estranho vale Bipe', async () => {
    localStorage.setItem(CHAVE_SOM, JSON.stringify({ escolhido: true, ligado: true, som: 'buzina' }));
    await abrir();
    await abrirMenu();

    expect(radio('Bipe')).toBeChecked();
  });

  it('teclado: só o marcado entra pelo Tab; as setas trocam, tocam a prévia e dão a volta; Esc devolve o foco ao avatar', async () => {
    await abrir();
    const usuario = await abrirMenu();
    expect(radio('Campainha')).toHaveAttribute('tabindex', '-1');
    radio('Bipe').focus();

    await usuario.keyboard('{ArrowDown}');
    expect(radio('Campainha')).toBeChecked();
    expect(radio('Campainha')).toHaveFocus();
    await usuario.keyboard('{ArrowRight}{ArrowRight}');
    expect(radio('Bipe')).toBeChecked();
    await usuario.keyboard('{ArrowUp}');
    expect(radio('Sino')).toBeChecked();
    await usuario.keyboard('{ArrowLeft}');
    expect(radio('Campainha')).toBeChecked();
    await usuario.keyboard('a');
    expect(radio('Campainha')).toBeChecked();

    await usuario.keyboard('{Escape}');
    expect(avatar()).toHaveFocus();
  });

  it('itens de 44 px, menu rola por dentro até a altura da tela menos a barra, e o cabeçalho "Alertas neste aparelho" não tem foco', async () => {
    await abrir();
    await abrirMenu();

    expect(interruptor()).toHaveClass('min-h-11', 'cursor-pointer');
    expect(radio('Bipe')).toHaveClass('min-h-11', 'cursor-pointer');
    expect(document.getElementById(avatar().getAttribute('aria-controls') as string)).toHaveClass('overflow-y-auto', 'max-h-[calc(100dvh-4.5rem)]', 'w-56');
    expect(screen.getByText('Alertas neste aparelho', { selector: 'p' })).not.toHaveAttribute('tabindex');
  });
});
