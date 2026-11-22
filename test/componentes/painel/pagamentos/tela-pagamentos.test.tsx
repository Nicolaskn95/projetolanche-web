import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
  conexaoDesconectada,
  conexaoReconectar,
  URL_AUTORIZACAO,
} from '../../../apoio/pagamentos';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Conexão do provedor PIX em /painel/pagamentos (RF29). */

function abrirTela(...respostas: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaPagamentos />
      </CascaPainel>
    </ProvedorSessao>,
  );
  return fetchSimulado;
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
  });

  it('reconectar: diz que o provedor recusou e oferece Conectar de novo', async () => {
    abrirTela([200, conexaoReconectar]);

    expect(
      await screen.findByText('O Mercado Pago recusou a conexão. Conecte de novo para voltar a receber PIX.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar de novo' })).toBeEnabled();
  });

  it('falha ao carregar: mostra o aviso com Tentar de novo', async () => {
    abrirTela([500, respostaErro('ERRO_INTERNO', 'Algo deu errado.')], [200, conexaoConectada]);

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
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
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

describe('aviso de conexão concluída', () => {
  it('vindo do retorno, mostra "Mercado Pago conectado." uma única vez', async () => {
    guardarAvisoConexao();
    abrirTela([200, conexaoConectada]);

    expect(await screen.findByText('Mercado Pago conectado.')).toBeInTheDocument();
  });

  it('depois de mostrar, apaga o aviso: abrir a tela outra vez não o repete', async () => {
    guardarAvisoConexao();
    abrirTela([200, conexaoConectada]);

    await screen.findByText('Mercado Pago conectado.');

    expect(lerAvisoConexao()).toBe(false);
  });

  it('sem passar pelo retorno, não mostra o aviso', async () => {
    abrirTela([200, conexaoConectada]);

    await screen.findByRole('heading', { name: 'PIX conectado' });
    expect(screen.queryByText('Mercado Pago conectado.')).toBeNull();
  });
});
