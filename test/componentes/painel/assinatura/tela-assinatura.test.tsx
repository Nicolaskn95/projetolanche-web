import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaAssinatura } from '@/componentes/painel/assinatura/tela-assinatura';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import {
  assinaturaAguardando,
  assinaturaAutorizada,
  assinaturaEmTeste,
  assinaturaPausada,
  assinaturaTesteVencido,
  planosDisponiveis,
  respostaInicioAssinatura,
} from '../../../apoio/assinatura';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Assinatura no painel, só leitura (RF15, RF32). */

function abrirTela(...respostas: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaAssinatura />
      </CascaPainel>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

const assign = vi.fn<(url: string) => void>();

beforeEach(() => {
  configurarBaseApi();
  assign.mockReset();
  vi.stubGlobal('location', { ...window.location, assign });
  // 29/11/2026 12:00 em São Paulo: antes do fim do teste de `assinaturaEmTeste` (05/12) e depois do de `assinaturaTesteVencido` (25/11).
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date('2026-11-29T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('situação da assinatura', () => {
  it('em teste: mostra a situação, o fim do teste no fuso de São Paulo e nenhum plano', async () => {
    abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis]);

    expect(await screen.findByRole('heading', { name: 'Assinatura', level: 1 })).toBeInTheDocument();
    expect(await screen.findByText('Teste grátis até 05/12/2026')).toBeInTheDocument();
    expect(screen.getByText('Situação da loja:')).toBeInTheDocument();
    expect(screen.getByText('Em teste')).toBeInTheDocument();
    expect(screen.getByText('Sem assinatura')).toBeInTheDocument();
    expect(screen.queryByText('Plano')).toBeNull();
    expect(screen.queryByText('Próxima cobrança')).toBeNull();
  });

  it('autorizada: mostra plano, valor e próxima cobrança, sem texto de teste', async () => {
    abrirTela([200, assinaturaAutorizada], [200, planosDisponiveis]);

    expect(await screen.findByText('Cobrança mensal automática')).toBeInTheDocument();
    expect(screen.getByText('Ativa')).toBeInTheDocument();
    expect(screen.getByText('Básico, R$ 49,90 por mês')).toBeInTheDocument();
    expect(screen.getByText('05/12/2026')).toBeInTheDocument();
    expect(screen.queryByText(/Teste grátis/u)).toBeNull();
    expect(document.querySelectorAll('p:empty')).toHaveLength(0);
  });
});

describe('planos disponíveis', () => {
  it('lista nome e valor mensal, com Assinar em cada plano', async () => {
    abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis]);

    const lista = await screen.findByRole('list');
    const itens = within(lista).getAllByRole('listitem');
    expect(itens).toHaveLength(2);
    expect(itens[0]).toHaveTextContent('Básico');
    expect(itens[0]).toHaveTextContent('R$ 49,90 por mês');
    expect(itens[1]).toHaveTextContent('Completo');
    expect(itens[1]).toHaveTextContent('R$ 99,90 por mês');
    expect(within(itens[0]).getByRole('button', { name: 'Assinar Básico' })).toBeEnabled();
    expect(within(itens[1]).getByRole('button', { name: 'Assinar Completo' })).toBeEnabled();
  });

  it('lista vazia: diz que não há plano', async () => {
    abrirTela([200, assinaturaEmTeste], [200, { planos: [] }]);

    expect(await screen.findByText('Nenhum plano disponível no momento.')).toBeInTheDocument();
  });
});

describe('carregando e falha', () => {
  it('mostra o carregando e depois o erro da API com Tentar de novo', async () => {
    abrirTela(
      [500, respostaErro('ERRO_INTERNO', 'Algo deu errado.')],
      [200, planosDisponiveis],
      [200, assinaturaEmTeste],
      [200, planosDisponiveis],
    );

    expect(screen.getByText('Abrindo o painel…')).toBeInTheDocument();
    expect(await screen.findByText('Não foi possível abrir a assinatura')).toBeInTheDocument();
    expect(screen.getByText('Algo deu errado.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Teste grátis até 05/12/2026')).toBeInTheDocument();
  });
});

describe('quando oferece Assinar (E6-4 (a), E6-6 (a))', () => {
  it.each([
    ['em teste', assinaturaEmTeste],
    ['aguardando autorização', assinaturaAguardando],
    ['pausada', assinaturaPausada],
    ['cancelada', { ...assinaturaPausada, situacao: 'cancelada' as const }],
    ['sem assinatura com a loja bloqueada', { ...assinaturaEmTeste, situacaoLoja: 'bloqueada' as const }],
  ])('%s: mostra Assinar em cada plano', async (_nome, assinatura) => {
    abrirTela([200, assinatura], [200, planosDisponiveis]);

    expect(await screen.findAllByRole('button', { name: /^Assinar / })).toHaveLength(2);
  });

  it('autorizada: sem Assinar, sem texto da mensalidade e sem troca de plano nem cancelamento', async () => {
    abrirTela([200, assinaturaAutorizada], [200, planosDisponiveis]);

    await screen.findByText('Cobrança mensal automática');
    expect(screen.queryByRole('button', { name: /assinar|trocar|cancelar/iu })).toBeNull();
    expect(screen.queryByText(/primeira mensalidade/iu)).toBeNull();
    expect(screen.queryByText(/trocar|cancelar|substitui/iu)).toBeNull();
  });
});

describe('texto da primeira mensalidade (suposição)', () => {
  it('antes do fim do teste: cobra no fim do teste grátis', async () => {
    abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis]);

    expect(
      await screen.findByText('A primeira mensalidade será cobrada em 05/12/2026 (fim do teste grátis); as seguintes, todo mês.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/substitui/iu)).toBeNull();
  });

  it('depois do fim do teste: cobra ao autorizar', async () => {
    abrirTela([200, assinaturaTesteVencido], [200, planosDisponiveis]);

    expect(
      await screen.findByText('A primeira mensalidade é cobrada ao autorizar; as seguintes, todo mês.'),
    ).toBeInTheDocument();
  });

  it('no instante exato do fim do teste: já cobra ao autorizar', async () => {
    vi.setSystemTime(new Date(assinaturaEmTeste.fimTeste));
    abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis]);

    expect(
      await screen.findByText('A primeira mensalidade é cobrada ao autorizar; as seguintes, todo mês.'),
    ).toBeInTheDocument();
  });

  it.each([
    ['aguardando autorização', assinaturaAguardando],
    ['pausada', assinaturaPausada],
  ])('%s: avisa que assinar de novo substitui a anterior', async (_nome, assinatura) => {
    abrirTela([200, assinatura], [200, planosDisponiveis]);

    expect(
      await screen.findByText('Assinar de novo substitui a assinatura anterior no Mercado Pago.'),
    ).toBeInTheDocument();
  });
});

describe('assinar um plano (RF32)', () => {
  it('trava o botão enquanto envia, manda só o planoId e navega para a página do Mercado Pago', async () => {
    const fetchSimulado = abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis], [200, respostaInicioAssinatura]);

    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(await screen.findByRole('button', { name: 'Assinar Completo' }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith(respostaInicioAssinatura.urlPagamento));
    const [, opcoes] = fetchSimulado.mock.calls[3];
    expect(opcoes.method).toBe('POST');
    expect(JSON.parse(String(opcoes.body))).toEqual({ planoId: planosDisponiveis.planos[1].id });
  });

  it('o botão fica desabilitado enquanto a chamada não termina', async () => {
    let liberar: (r: Response) => void = () => undefined;
    const pendente = new Promise<Response>((resolve) => (liberar = resolve));
    const fetchSimulado = abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis]);
    const anterior = fetchSimulado.getMockImplementation()!;
    fetchSimulado.mockImplementation(async (url, opcoes) => (opcoes.method === 'POST' ? pendente : anterior(url, opcoes)));

    const botao = await screen.findByRole('button', { name: 'Assinar Básico' });
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(botao);

    expect(await screen.findByRole('button', { name: /Assinando/u })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Assinar Completo' })).toBeDisabled();
    await act(async () => liberar(new Response(JSON.stringify(respostaInicioAssinatura), { status: 200 })));
  });

  it('PLANO_NAO_ENCONTRADO: relê os planos e mostra a mensagem', async () => {
    abrirTela(
      [200, assinaturaEmTeste],
      [200, planosDisponiveis],
      [404, respostaErro('PLANO_NAO_ENCONTRADO', 'Esse plano não está mais disponível.')],
      [200, assinaturaEmTeste],
      [200, { planos: [planosDisponiveis.planos[1]] }],
    );

    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(await screen.findByRole('button', { name: 'Assinar Básico' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Esse plano não está mais disponível.');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Assinar Básico' })).toBeNull());
    expect(screen.getByRole('button', { name: 'Assinar Completo' })).toBeEnabled();
    expect(assign).not.toHaveBeenCalled();
  });

  it('ASSINATURA_JA_AUTORIZADA: relê a assinatura e mostra a mensagem, sem Assinar', async () => {
    abrirTela(
      [200, assinaturaEmTeste],
      [200, planosDisponiveis],
      [409, respostaErro('ASSINATURA_JA_AUTORIZADA', 'Sua assinatura já está ativa.')],
      [200, assinaturaAutorizada],
      [200, planosDisponiveis],
    );

    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(await screen.findByRole('button', { name: 'Assinar Básico' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sua assinatura já está ativa.');
    expect(await screen.findByText('Cobrança mensal automática')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Assinar / })).toBeNull();
  });

  it('COBRANCA_ASSINATURA_INDISPONIVEL: mostra a mensagem e deixa tentar de novo', async () => {
    abrirTela(
      [200, assinaturaEmTeste],
      [200, planosDisponiveis],
      [503, respostaErro('COBRANCA_ASSINATURA_INDISPONIVEL', 'O Mercado Pago está fora do ar. Tente de novo.')],
      [200, respostaInicioAssinatura],
    );
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await usuario.click(await screen.findByRole('button', { name: 'Assinar Básico' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O Mercado Pago está fora do ar. Tente de novo.');
    expect(screen.getByRole('button', { name: 'Assinar Básico' })).toBeEnabled();

    await usuario.click(screen.getByRole('button', { name: 'Assinar Básico' }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith(respostaInicioAssinatura.urlPagamento));
  });
});

describe('volta do Mercado Pago', () => {
  const MENSAGEM = 'Estamos confirmando sua assinatura com o Mercado Pago.';

  function simularLeituras(lerAssinatura: () => unknown) {
    const fetchSimulado = vi.fn(async (url: URL) => {
      const caminho = String(url);
      const corpo = caminho.endsWith('/planos')
        ? planosDisponiveis
        : caminho.endsWith('/api/painel/assinatura')
          ? lerAssinatura()
          : sessaoLojista;
      return new Response(JSON.stringify(corpo), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchSimulado);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaAssinatura />
        </CascaPainel>
      </ProvedorSessao>,
    );
    return fetchSimulado;
  }

  const leituras = (fetchSimulado: ReturnType<typeof vi.fn>) =>
    fetchSimulado.mock.calls.filter(([url]) => String(url).endsWith('/api/painel/assinatura')).length;

  it('aguardando autorização: avisa, relê a cada 5 s e mostra a situação nova quando ela chega', async () => {
    let atual: unknown = assinaturaAguardando;
    const fetchSimulado = simularLeituras(() => atual);
    expect(await screen.findByText(MENSAGEM)).toBeInTheDocument();
    const antes = leituras(fetchSimulado);

    await act(() => vi.advanceTimersByTimeAsync(4_999));
    expect(leituras(fetchSimulado)).toBe(antes);
    atual = assinaturaAutorizada;
    await act(() => vi.advanceTimersByTimeAsync(1));

    expect(await screen.findByText('Cobrança mensal automática')).toBeInTheDocument();
    expect(screen.queryByText(MENSAGEM)).toBeNull();
    expect(leituras(fetchSimulado)).toBe(antes + 1);
  });

  it('para de reler depois de 1 minuto e some a mensagem, mostrando a situação lida', async () => {
    const fetchSimulado = simularLeituras(() => assinaturaAguardando);
    expect(await screen.findByText(MENSAGEM)).toBeInTheDocument();
    const antes = leituras(fetchSimulado);

    for (let segundos = 0; segundos < 60; segundos += 5) {
      await act(() => vi.advanceTimersByTimeAsync(5_000));
    }

    expect(leituras(fetchSimulado)).toBe(antes + 12);
    expect(screen.queryByText(MENSAGEM)).toBeNull();
    expect(screen.getByText('Aguardando autorização no Mercado Pago')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(leituras(fetchSimulado)).toBe(antes + 12);
  });

  it('com outra situação, não avisa nem relê', async () => {
    const fetchSimulado = simularLeituras(() => assinaturaEmTeste);
    await screen.findByText('Teste grátis até 05/12/2026');
    const antes = leituras(fetchSimulado);

    await act(() => vi.advanceTimersByTimeAsync(30_000));

    expect(screen.queryByText(MENSAGEM)).toBeNull();
    expect(leituras(fetchSimulado)).toBe(antes);
  });
});
