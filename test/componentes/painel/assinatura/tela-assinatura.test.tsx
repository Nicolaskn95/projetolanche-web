import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaAssinatura } from '@/componentes/painel/assinatura/tela-assinatura';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { assinaturaAutorizada, assinaturaEmTeste, planosDisponiveis } from '../../../apoio/assinatura';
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

beforeEach(() => {
  configurarBaseApi();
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
  it('lista nome e valor mensal, sem botão de assinar', async () => {
    abrirTela([200, assinaturaEmTeste], [200, planosDisponiveis]);

    const lista = await screen.findByRole('list');
    const itens = within(lista).getAllByRole('listitem');
    expect(itens).toHaveLength(2);
    expect(itens[0]).toHaveTextContent('Básico');
    expect(itens[0]).toHaveTextContent('R$ 49,90 por mês');
    expect(itens[1]).toHaveTextContent('Completo');
    expect(itens[1]).toHaveTextContent('R$ 99,90 por mês');
    expect(screen.queryByRole('button', { name: /assinar/iu })).toBeNull();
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
