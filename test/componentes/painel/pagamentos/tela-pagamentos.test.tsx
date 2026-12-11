import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ConfiguracaoPixPlataforma } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaPagamentos } from '@/componentes/painel/pagamentos/tela-pagamentos';
import { apagarAvisoConexao, guardarAvisoConexao, lerAvisoConexao } from '@/pagamentos/aviso-conexao';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  FALHA_DE_REDE,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import {
  conexaoConectada,
  conexaoConectadaPagBank,
  conexaoDesconectada,
  conexaoReconectar,
  conexaoReconectarPagBank,
  pixPlataformaDesligado,
  pixPlataformaLigado,
  pixPlataformaPagBank,
  URL_AUTORIZACAO,
} from '../../../apoio/pagamentos';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Conexão do provedor PIX em /painel/pagamentos (RF29). */

/** Sessão, conexão, definição da plataforma (lidas juntas, nessa ordem) e as respostas seguintes. */
function abrirTelaCom(plataforma: ConfiguracaoPixPlataforma, conexao: RespostaSimulada, ...respostas: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], conexao, [200, plataforma], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaPagamentos />
      </CascaPainel>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

function abrirTela(conexao: RespostaSimulada, ...respostas: RespostaSimulada[]) {
  return abrirTelaCom(pixPlataformaLigado, conexao, ...respostas);
}

const assign = vi.fn<(url: string) => void>();

beforeEach(() => {
  configurarBaseApi();
  apagarAvisoConexao();
  assign.mockReset();
  vi.stubGlobal('location', { ...window.location, assign });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('situação da conexão', () => {
  it('desconectado: explica o que muda e oferece Conectar', async () => {
    abrirTela([200, conexaoDesconectada]);

    expect(await screen.findByRole('heading', { name: 'Pagamentos', level: 1 })).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Conecte sua conta do Mercado Pago para receber PIX; sem conexão, a loja aceita só Dinheiro e Cartão na Entrega.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar' })).toBeEnabled();
  });

  it('conectado: mostra o provedor e quando conectou, sem oferecer conectar', async () => {
    abrirTela([200, conexaoConectada]);

    expect(await screen.findByRole('heading', { name: 'PIX conectado' })).toBeInTheDocument();
    expect(screen.getByText(/^Mercado Pago, conectado em 20\/11\/2026 às 14:30/u)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Conectar/u })).toBeNull();
    expect(screen.getByText(/O PIX aparece no checkout da sua loja\.$/u)).toBeInTheDocument();
  });

  it('reconectar: diz que o provedor recusou e oferece Conectar de novo', async () => {
    abrirTela([200, conexaoReconectar]);

    expect(
      await screen.findByText('O Mercado Pago recusou a conexão. Conecte de novo para voltar a receber PIX.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar de novo' })).toBeEnabled();
  });

  it('falha ao carregar: mostra o aviso com Tentar de novo', async () => {
    abrirTela(
      [500, respostaErro('ERRO_INTERNO', 'Algo deu errado.')],
      [200, conexaoConectada],
      [200, pixPlataformaLigado],
    );

    expect(await screen.findByText('Algo deu errado.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('heading', { name: 'PIX conectado' })).toBeInTheDocument();
  });
});

describe('Conectar', () => {
  it('chama a rota de início e navega para a URL de autorização', async () => {
    const fetchSimulado = abrirTela([200, conexaoDesconectada], [200, { urlAutorizacao: URL_AUTORIZACAO }]);

    await userEvent.click(await screen.findByRole('button', { name: 'Conectar' }));

    await waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith(URL_AUTORIZACAO));
    const { url, opcoes } = chamadaFeita(fetchSimulado, 3);
    expect(new URL(url).pathname).toBe('/api/painel/provedor-pix/conexao/inicio');
    expect(opcoes.method).toBe('POST');
  });

  it('enquanto espera a resposta, trava o botão', async () => {
    const fetchSimulado = abrirTela([200, conexaoReconectar]);
    await screen.findByRole('button', { name: 'Conectar de novo' });
    fetchSimulado.mockReturnValueOnce(new Promise<Response>(() => undefined));

    await userEvent.click(screen.getByRole('button', { name: 'Conectar de novo' }));

    expect(screen.getByRole('button', { name: 'Conectando…' })).toBeDisabled();
  });

  it('se a API falha, mostra a mensagem, não navega e deixa tentar de novo', async () => {
    abrirTela(
      [200, conexaoDesconectada],
      [502, respostaErro('PROVEDOR_PIX_INDISPONIVEL', 'O Mercado Pago não respondeu.')],
      FALHA_DE_REDE,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Conectar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('O Mercado Pago não respondeu.');
    expect(assign).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Conectar' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Conectar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Não foi possível concluir agora/u);
  });
});

describe('Desconectar', () => {
  const TEXTO_CONFIRMACAO =
    'O PIX sai do checkout na hora. Pedidos PIX já pagos que forem recusados ou cancelados depois não serão estornados automaticamente: devolva o valor pela sua conta no Mercado Pago.';

  it('desconectado não tem o botão', async () => {
    abrirTela([200, conexaoDesconectada]);
    await screen.findByRole('heading', { name: 'PIX não conectado' });
    expect(screen.queryByRole('button', { name: 'Desconectar' })).toBeNull();
  });

  it.each([
    ['conectado', conexaoConectada],
    ['reconectar', conexaoReconectar],
  ])('%s: o botão abre a confirmação com o aviso, sem chamar a API', async (_nome, conexao) => {
    const fetchSimulado = abrirTela([200, conexao]);

    await userEvent.click(await screen.findByRole('button', { name: 'Desconectar' }));

    const dialogo = screen.getByRole('dialog', { name: 'Desconectar o Mercado Pago' });
    expect(within(dialogo).getByText(TEXTO_CONFIRMACAO)).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('cancelar a confirmação não chama a API e fecha o diálogo', async () => {
    const fetchSimulado = abrirTela([200, conexaoConectada]);
    await userEvent.click(await screen.findByRole('button', { name: 'Desconectar' }));

    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('heading', { name: 'PIX conectado' })).toBeInTheDocument();
  });

  it('confirmar chama DELETE, relê a conexão e mostra desconectado', async () => {
    const fetchSimulado = abrirTela([200, conexaoConectada], [204], [200, conexaoDesconectada], [200, pixPlataformaLigado]);
    await userEvent.click(await screen.findByRole('button', { name: 'Desconectar' }));

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desconectar' }));

    expect(await screen.findByRole('heading', { name: 'PIX não conectado' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Desconectar' })).toBeNull();
    expect(chamadaFeita(fetchSimulado, 3).opcoes.method).toBe('DELETE');
    expect(new URL(chamadaFeita(fetchSimulado, 4).url).pathname).toBe('/api/painel/provedor-pix');
  });

  it('pedido aguardando pagamento: mostra a mensagem da API e a situação continua conectado', async () => {
    abrirTela(
      [200, conexaoConectada],
      [409, respostaErro('PEDIDOS_PIX_AGUARDANDO_PAGAMENTO', 'Há 2 pedidos PIX aguardando pagamento.')],
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Desconectar' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desconectar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Há 2 pedidos PIX aguardando pagamento.');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: 'PIX conectado' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desconectar' })).toBeEnabled();
  });

  it('durante o envio o botão fica travado e um toque duplo faz uma chamada só', async () => {
    const fetchSimulado = abrirTela([200, conexaoConectada]);
    await userEvent.click(await screen.findByRole('button', { name: 'Desconectar' }));
    fetchSimulado.mockReturnValueOnce(new Promise<Response>(() => undefined));
    const confirmar = within(screen.getByRole('dialog')).getByRole('button', { name: 'Desconectar' });

    await userEvent.dblClick(confirmar);

    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desconectando…' })).toBeDisabled();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });
});

describe('aviso de conexão concluída', () => {
  it('vindo do retorno, mostra "Mercado Pago conectado." uma única vez', async () => {
    guardarAvisoConexao('mercado_pago');
    abrirTela([200, conexaoConectada]);

    expect(await screen.findByText('Mercado Pago conectado.')).toBeInTheDocument();
  });

  it('depois de mostrar, apaga o aviso: abrir a tela outra vez não o repete', async () => {
    guardarAvisoConexao('mercado_pago');
    abrirTela([200, conexaoConectada]);

    await screen.findByText('Mercado Pago conectado.');

    expect(lerAvisoConexao()).toBeNull();
  });

  it('sem passar pelo retorno, não mostra o aviso', async () => {
    abrirTela([200, conexaoConectada]);

    await screen.findByRole('heading', { name: 'PIX conectado' });
    expect(screen.queryByText('Mercado Pago conectado.')).toBeNull();
  });
});

describe('PIX definido pela plataforma (E6-11 (a))', () => {
  it('desligado: diz que a plataforma desativou e esconde Conectar', async () => {
    abrirTelaCom(pixPlataformaDesligado, [200, conexaoDesconectada]);

    expect(await screen.findByText('PIX desativado pela plataforma.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Conectar/u })).toBeNull();
  });

  it('desligado e conectado: mostra a situação e mantém Desconectar', async () => {
    abrirTelaCom(pixPlataformaDesligado, [200, conexaoConectada]);

    expect(await screen.findByRole('heading', { name: 'PIX conectado' })).toBeInTheDocument();
    expect(screen.getByText('PIX desativado pela plataforma.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desconectar' })).toBeEnabled();
    expect(screen.getByText(/^Mercado Pago, conectado em 20\/11\/2026 às 14:30/u)).toBeInTheDocument();
    expect(screen.queryByText(/O PIX aparece no checkout/u)).toBeNull();
  });

  it('desligado e a conexão a reconectar: esconde Conectar de novo e mantém Desconectar', async () => {
    abrirTelaCom(pixPlataformaDesligado, [200, conexaoReconectar]);

    await screen.findByText('PIX desativado pela plataforma.');
    expect(screen.queryByRole('button', { name: /Conectar/u })).toBeNull();
    expect(screen.getByRole('button', { name: 'Desconectar' })).toBeEnabled();
  });

  it('ligado: não mostra o aviso e oferece Conectar', async () => {
    abrirTela([200, conexaoDesconectada]);

    expect(await screen.findByRole('button', { name: 'Conectar' })).toBeEnabled();
    expect(screen.queryByText('PIX desativado pela plataforma.')).toBeNull();
  });

  it('PIX_DESATIVADO_PLATAFORMA ao conectar: mostra a mensagem, relê a definição e esconde Conectar', async () => {
    const fetchSimulado = abrirTela(
      [200, conexaoDesconectada],
      [409, respostaErro('PIX_DESATIVADO_PLATAFORMA', 'PIX desativado pela plataforma.')],
      [200, conexaoDesconectada],
      [200, pixPlataformaDesligado],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Conectar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('PIX desativado pela plataforma.');
    await waitFor(() => expect(screen.queryByRole('button', { name: /Conectar/u })).toBeNull());
    expect(new URL(chamadaFeita(fetchSimulado, 5).url).pathname).toBe('/api/painel/provedor-pix/plataforma');
    expect(assign).not.toHaveBeenCalled();
  });

  it('outro erro ao conectar não relê nada', async () => {
    const fetchSimulado = abrirTela(
      [200, conexaoDesconectada],
      [502, respostaErro('PROVEDOR_PIX_INDISPONIVEL', 'O Mercado Pago não respondeu.')],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Conectar' }));

    await screen.findByRole('alert');
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });
});

describe('nome do provedor nos textos (S5-7)', () => {
  const DESCRICAO = (provedor: string) =>
    `Receba PIX direto na sua conta do ${provedor}. Dinheiro e Cartão na Entrega continuam sempre aceitos.`;

  it('enquanto carrega, a descrição não cita provedor', async () => {
    abrirTela([200, conexaoDesconectada]);

    expect(
      await screen.findByText('Receba PIX direto na sua conta. Dinheiro e Cartão na Entrega continuam sempre aceitos.'),
    ).toBeInTheDocument();
  });

  it('plataforma no Mercado Pago: descrição e convite citam o Mercado Pago', async () => {
    abrirTela([200, conexaoDesconectada]);

    expect(await screen.findByText(DESCRICAO('Mercado Pago'))).toBeInTheDocument();
    expect(
      screen.getByText(/^Conecte sua conta do Mercado Pago para receber PIX; sem conexão/u),
    ).toBeInTheDocument();
  });

  it('plataforma no PagBank: descrição e convite citam o PagBank', async () => {
    abrirTelaCom(pixPlataformaPagBank, [200, conexaoDesconectada]);

    expect(await screen.findByText(DESCRICAO('PagBank'))).toBeInTheDocument();
    expect(
      screen.getByText(
        'Conecte sua conta do PagBank para receber PIX; sem conexão, a loja aceita só Dinheiro e Cartão na Entrega.',
      ),
    ).toBeInTheDocument();
  });

  it('reconectar cita o provedor da conexão, não o da plataforma', async () => {
    abrirTelaCom(pixPlataformaLigado, [200, conexaoReconectarPagBank]);

    expect(
      await screen.findByText('O PagBank recusou a conexão. Conecte de novo para voltar a receber PIX.'),
    ).toBeInTheDocument();
  });

  it('loja no PagBank e plataforma no Mercado Pago: aviso da seção 11.40 e Conectar para o Mercado Pago', async () => {
    abrirTelaCom(pixPlataformaLigado, [200, conexaoConectadaPagBank]);

    expect(
      await screen.findByText(
        'Sua conta está conectada ao PagBank, mas a plataforma usa o Mercado Pago. Conecte sua conta no Mercado Pago para voltar a receber PIX.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/^PagBank, conectado em/u)).toBeInTheDocument();
  });

  it('ao conectar diz que abre o provedor da plataforma', async () => {
    abrirTelaCom(
      pixPlataformaPagBank,
      [200, conexaoDesconectada],
      [200, { urlAutorizacao: URL_AUTORIZACAO }],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Conectar' }));

    expect(await screen.findByText('Abrindo o PagBank…')).toBeInTheDocument();
  });

  it('depois da volta, o aviso cita o provedor da conexão concluída', async () => {
    guardarAvisoConexao('pagbank');
    abrirTelaCom(pixPlataformaLigado, [200, conexaoConectadaPagBank]);

    expect(await screen.findByText('PagBank conectado.')).toBeInTheDocument();
  });
});
