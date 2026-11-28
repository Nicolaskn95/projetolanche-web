import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaAdmin } from '@/componentes/admin/casca-admin';
import { TelaLojas } from '@/componentes/admin/lojas/tela-lojas';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { CURSOR_LOJAS, listaLojasAdmin, lojaDoZe, lojaEmTeste } from '../../apoio/lojas-admin';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Lojas em /admin/lojas (RF14, RF15). */

function abrirTela(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin], ...respostas);
  render(
    <ProvedorSessao>
      <CascaAdmin>
        <TelaLojas />
      </CascaAdmin>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

async function itens() {
  return within(await screen.findByRole('list', { name: 'Lojas da plataforma' })).getAllByRole('listitem');
}

describe('TelaLojas', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra, por loja, nome, lojista, situações pelos rótulos, plano com valor e datas no fuso de São Paulo', async () => {
    abrirTela([200, listaLojasAdmin]);

    const [ze] = await itens();

    expect(ze).toHaveTextContent('Lanchonete do Zé');
    expect(ze).toHaveTextContent('José Almeida');
    expect(ze).toHaveTextContent('ze@exemplo.com');
    expect(ze).toHaveTextContent('Ativa');
    expect(ze).toHaveTextContent('Cobrança mensal automática');
    expect(ze).toHaveTextContent('Básico');
    expect(ze).toHaveTextContent('R$ 49,90');
    expect(ze).toHaveTextContent('21/11/2026');
    expect(ze).toHaveTextContent('10/11/2026');
    expect(ze).toHaveTextContent('04/12/2026');
  });

  it('o slug é um link para a página da loja em nova aba', async () => {
    abrirTela([200, listaLojasAdmin]);

    const link = await screen.findByRole('link', { name: /lanchonete-do-ze/ });

    expect(link).toHaveAttribute('href', '/lanchonete-do-ze');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('sem plano e sem cobrança, mostra "Sem plano" e "—"', async () => {
    abrirTela([200, listaLojasAdmin]);

    const emTeste = (await itens())[1];

    expect(emTeste).toHaveTextContent('Em teste');
    expect(emTeste).toHaveTextContent('Sem assinatura');
    expect(emTeste).toHaveTextContent('Sem plano');
    expect(emTeste).toHaveTextContent('28/11/2026');
    expect(within(emTeste).getByText('Próxima cobrança').nextElementSibling).toHaveTextContent('—');
  });

  it('não oferece bloquear nem criar conta', async () => {
    abrirTela([200, listaLojasAdmin]);
    await itens();

    expect(screen.queryByRole('button', { name: /bloquear|criar conta/i })).not.toBeInTheDocument();
  });

  it('lista vazia mostra "Nenhuma loja cadastrada." e nenhum "Carregar mais"', async () => {
    abrirTela([200, { lojas: [], proximoCursor: null }]);

    expect(await screen.findByText('Nenhuma loja cadastrada.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('"Carregar mais" acrescenta a página seguinte com o cursor, sem repetir, e some quando ele é null', async () => {
    const fetchSimulado = abrirTela(
      [200, { lojas: [lojaDoZe], proximoCursor: CURSOR_LOJAS }],
      [200, { lojas: [lojaEmTeste], proximoCursor: null }],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    await screen.findByText('Pastelaria da Ana');
    expect(await itens()).toHaveLength(2);
    expect(chamadaFeita(fetchSimulado, 1).url).toMatch(/\/api\/admin\/lojas$/);
    expect(chamadaFeita(fetchSimulado, 2).url).toMatch(new RegExp(`/api/admin/lojas\\?cursor=${CURSOR_LOJAS}$`));
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('falha ao abrir a lista mostra o aviso com "Tentar de novo"', async () => {
    abrirTela(FALHA_DE_REDE, [200, listaLojasAdmin]);

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Lanchonete do Zé')).toBeInTheDocument();
  });

  it('mostra a mensagem da API quando a lista é recusada', async () => {
    abrirTela([403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')]);

    expect(await screen.findByText('Acesso negado.')).toBeInTheDocument();
  });

  it('não grava nome nem e-mail do lojista no localStorage nem no console', async () => {
    const log = vi.spyOn(console, 'log');
    abrirTela([200, listaLojasAdmin]);
    await itens();

    expect(JSON.stringify({ ...localStorage })).not.toMatch(/José|ze@exemplo/);
    expect(log).not.toHaveBeenCalled();
  });
});
