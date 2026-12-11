import { render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaRetornoConexao } from '@/componentes/painel/pagamentos/tela-retorno-conexao';
import { apagarAvisoConexao, lerAvisoConexao } from '@/pagamentos/aviso-conexao';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { roteadorSimulado } from '../../../apoio/navegacao';
import { CODIGO_OAUTH, conexaoConectada, conexaoConectadaPagBank, ESTADO_OAUTH } from '../../../apoio/pagamentos';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Retorno do OAuth em /painel/pagamentos/retorno (RF29, RNF08). */

type Parametros = Partial<Record<'codigo' | 'estado' | 'erro', string>>;

function abrirRetorno(parametros: Parametros, ...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <StrictMode>
      <ProvedorSessao>
        <CascaPainel>
          <TelaRetornoConexao {...parametros} />
        </CascaPainel>
      </ProvedorSessao>
    </StrictMode>,
  );
  return fetchSimulado;
}

const chamadasDeConclusao = (fetchSimulado: ReturnType<typeof simularRespostasApi>) =>
  fetchSimulado.mock.calls.filter(([url]) => String(url).endsWith('/api/painel/provedor-pix/conexao'));

beforeEach(() => {
  configurarBaseApi();
  roteadorSimulado.replace.mockReset();
  apagarAvisoConexao();
  localStorage.clear();
});

describe('retorno com code e state', () => {
  it('conclui a conexão uma única vez, mesmo com o efeito rodando duas vezes, e volta a Pagamentos', async () => {
    const fetchSimulado = abrirRetorno({ codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH }, [200, conexaoConectada]);

    await waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledExactlyOnceWith('/painel/pagamentos'));

    expect(chamadasDeConclusao(fetchSimulado)).toHaveLength(1);
    const [, opcoes] = chamadasDeConclusao(fetchSimulado)[0];
    expect(opcoes.method).toBe('POST');
    expect(JSON.parse(String(opcoes.body))).toEqual({ codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH });
    expect(lerAvisoConexao()).toBe('mercado_pago');
  });

  it('enquanto conclui, avisa que está concluindo', async () => {
    const fetchSimulado = simularRespostasApi([200, sessaoLojista]);
    // Depois da renovação da sessão, a conclusão nunca responde.
    fetchSimulado.mockImplementationOnce(fetchSimulado.getMockImplementation()!);
    fetchSimulado.mockReturnValue(new Promise<Response>(() => undefined));
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaRetornoConexao codigo={CODIGO_OAUTH} estado={ESTADO_OAUTH} />
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Concluindo a conexão do PIX…')).toBeInTheDocument();
  });

  it.each([
    ['ESTADO_CONEXAO_INVALIDO', 400, 'O link de retorno expirou.'],
    ['CONEXAO_PIX_RECUSADA', 422, 'O Mercado Pago recusou a conexão.'],
    ['PROVEDOR_PIX_INDISPONIVEL', 503, 'O Mercado Pago não respondeu.'],
    // O link volta a Pagamentos, que lê a definição da plataforma de novo (E6-11 (a)).
    ['PIX_DESATIVADO_PLATAFORMA', 409, 'PIX desativado pela plataforma.'],
  ] as const)('%s mostra a mensagem e Tentar de novo, sem voltar a Pagamentos', async (codigo, status, mensagem) => {
    abrirRetorno({ codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH }, [status, respostaErro(codigo, mensagem)]);

    expect(await screen.findByText(mensagem)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tentar de novo' })).toHaveAttribute('href', '/painel/pagamentos');
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
    expect(lerAvisoConexao()).toBeNull();
  });

  it('guarda o provedor da conexão concluída para o aviso', async () => {
    abrirRetorno({ codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH }, [200, conexaoConectadaPagBank]);

    await waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalled());

    expect(lerAvisoConexao()).toBe('pagbank');
  });

  it('falha sem nome de provedor no título', async () => {
    abrirRetorno({ codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH }, [503, respostaErro('PROVEDOR_PIX_INDISPONIVEL', 'Fora do ar.')]);

    expect(await screen.findByText('Não foi possível conectar o PIX')).toBeInTheDocument();
  });

  it('nunca grava o código nem o estado no armazenamento do navegador', async () => {
    abrirRetorno({ codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH }, [200, conexaoConectada]);
    await waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalled());

    const guardado = JSON.stringify([{ ...localStorage }, { ...sessionStorage }]);
    expect(guardado).not.toContain(CODIGO_OAUTH);
    expect(guardado).not.toContain(ESTADO_OAUTH);
  });
});

describe('retorno sem conexão concluída', () => {
  it.each([
    ['com error', { erro: 'access_denied', codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH }],
    ['sem code', { estado: ESTADO_OAUTH }],
    ['sem state', { codigo: CODIGO_OAUTH }],
    ['sem nada', {}],
    ['com state fora do formato', { codigo: CODIGO_OAUTH, estado: 'curto' }],
  ] as const)('%s: diz que não concluiu, sem chamar a API', async (_nome, parametros) => {
    const fetchSimulado = abrirRetorno(parametros);

    expect(await screen.findByText('A conexão não foi concluída.')).toBeInTheDocument();
    expect(
      screen.getByText(
        'A conexão do PIX não foi autorizada. Volte para Pagamentos e conecte de novo quando quiser.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para Pagamentos' })).toHaveAttribute(
      'href',
      '/painel/pagamentos',
    );
    expect(chamadasDeConclusao(fetchSimulado)).toHaveLength(0);
  });
});
