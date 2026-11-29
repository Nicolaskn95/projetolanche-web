import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSituacaoLoja, useSomenteLeitura } from '@/componentes/painel/situacao-loja';
import { chamarRotaComCorpo } from '@/servicos/api/cliente-http';
import { rotaObterAssinatura } from '@/contratos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista } from '../../apoio/autenticacao';
import { assinaturaAutorizada, assinaturaEmTeste, assinaturaTesteVencido } from '../../apoio/assinatura';
import { roteadorSimulado } from '../../apoio/navegacao';

const caminhoAtual = vi.hoisted(() => ({ valor: '/painel' }));
vi.mock('next/navigation', async () => ({
  ...(await import('../../apoio/navegacao')).moduloNavegacaoSimulado,
  usePathname: () => caminhoAtual.valor,
}));

function Estado() {
  return <p>{useSomenteLeitura() ? 'somente leitura' : 'editavel'}</p>;
}

function renderizar() {
  return render(
    <ProvedorSessao>
      <ProvedorSituacaoLoja>
        <CascaPainel>
          <Estado />
        </CascaPainel>
      </ProvedorSituacaoLoja>
    </ProvedorSessao>,
  );
}

const bloqueadaPagamento = { ...assinaturaTesteVencido, situacaoLoja: 'bloqueada' } as const;
const bloqueadaAdmin = { ...assinaturaAutorizada, situacaoLoja: 'bloqueada', bloqueadaPeloSuperAdmin: true } as const;

describe('faixa e somente leitura do painel', () => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
    caminhoAtual.valor = '/painel';
  });

  it.each([
    ['teste', assinaturaEmTeste],
    ['ativa', assinaturaAutorizada],
  ])('com a loja %s não mostra faixa e o painel é editável', async (_nome, assinatura) => {
    simularRespostasApi([200, sessaoLojista], [200, assinatura]);
    renderizar();
    expect(await screen.findByText('editavel')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('inadimplente: faixa do teste vencido com o link, e continua editável', async () => {
    simularRespostasApi([200, sessaoLojista], [200, assinaturaTesteVencido]);
    renderizar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Seu teste grátis terminou em 25/11/2026 às 12:00');
    expect(screen.getByRole('link', { name: 'Ir para Assinatura' })).toHaveAttribute('href', '/painel/assinatura');
    expect(screen.getByText('editavel')).toBeVisible();
  });

  it('bloqueada por falta de pagamento: faixa com o link e somente leitura', async () => {
    simularRespostasApi([200, sessaoLojista], [200, bloqueadaPagamento]);
    renderizar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Loja bloqueada por falta de pagamento desde 28/11/2026');
    expect(screen.getByRole('link', { name: 'Ir para Assinatura' })).toBeVisible();
    expect(screen.getByText('somente leitura')).toBeVisible();
  });

  it('bloqueada pelo Super Admin: faixa da administração, sem link, somente leitura', async () => {
    simularRespostasApi([200, sessaoLojista], [200, bloqueadaAdmin]);
    renderizar();
    expect(await screen.findByRole('alert')).toHaveTextContent('bloqueada pela administração da plataforma');
    expect(screen.queryByRole('link', { name: 'Ir para Assinatura' })).toBeNull();
    expect(screen.getByText('somente leitura')).toBeVisible();
  });

  it('PAINEL_SOMENTE_LEITURA vindo do servidor faz o painel reler a assinatura; ao pagar, a faixa some', async () => {
    const fetchSimulado = simularRespostasApi(
      [200, sessaoLojista],
      [200, assinaturaEmTeste],
      [403, respostaErro('PAINEL_SOMENTE_LEITURA')],
      [200, bloqueadaPagamento],
    );
    renderizar();
    expect(await screen.findByText('editavel')).toBeVisible();

    await expect(chamarRotaComCorpo(rotaObterAssinatura, {})).rejects.toBeDefined();
    expect(await screen.findByText('somente leitura')).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });

  it('ao pagar, a leitura seguinte traz ativa: a faixa some e o painel volta a ser editável, sem novo login', async () => {
    simularRespostasApi(
      [200, sessaoLojista],
      [200, bloqueadaPagamento],
      [403, respostaErro('PAINEL_SOMENTE_LEITURA')],
      [200, assinaturaAutorizada],
    );
    renderizar();
    expect(await screen.findByText('somente leitura')).toBeVisible();

    await expect(chamarRotaComCorpo(rotaObterAssinatura, {})).rejects.toBeDefined();
    expect(await screen.findByText('editavel')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  it('lê a assinatura de novo a cada troca de tela', async () => {
    simularRespostasApi([200, sessaoLojista], [200, assinaturaEmTeste], [200, bloqueadaPagamento]);
    const { rerender } = renderizar();
    expect(await screen.findByText('editavel')).toBeVisible();

    caminhoAtual.valor = '/painel/pedidos';
    rerender(
      <ProvedorSessao>
        <ProvedorSituacaoLoja>
          <CascaPainel>
            <Estado />
          </CascaPainel>
        </ProvedorSituacaoLoja>
      </ProvedorSessao>,
    );
    expect(await screen.findByText('somente leitura')).toBeVisible();
  });

  it('a falha ao ler a assinatura não derruba o painel', async () => {
    simularRespostasApi([200, sessaoLojista], [500, respostaErro('ERRO_INTERNO')]);
    renderizar();
    expect(await screen.findByText('editavel')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
