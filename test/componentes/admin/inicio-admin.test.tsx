import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaAdmin } from '@/componentes/admin/casca-admin';
import { InicioAdmin } from '@/componentes/admin/inicio-admin';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, FALHA_DE_REDE, type RespostaSimulada, simularRespostasApi } from '../../apoio/api';
import { sessaoSuperAdmin } from '../../apoio/autenticacao';
import { metricasPlataforma } from '../../apoio/metricas';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Início do /admin: atalhos e métricas da plataforma (RF34). */

function abrir(...respostas: RespostaSimulada[]) {
  simularRespostasApi([200, sessaoSuperAdmin], ...respostas);
  render(
    <ProvedorSessao>
      <CascaAdmin>
        <InicioAdmin />
      </CascaAdmin>
    </ProvedorSessao>,
  );
}

function valorDe(rotulo: string) {
  const lista = screen.getByRole('list', { name: 'Métricas da plataforma' });
  return within(lista).getByText(rotulo).closest('li') as HTMLElement;
}

describe('InicioAdmin', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra os números da rota, sem contar nada por conta própria', async () => {
    abrir([200, metricasPlataforma]);

    await screen.findByText('Receita mensal recorrente');
    expect(within(valorDe('Lojas')).getByText('18')).toBeVisible();
    expect(within(valorDe('Em teste')).getByText('3')).toBeVisible();
    expect(within(valorDe('Ativas')).getByText('12')).toBeVisible();
    expect(within(valorDe('Inadimplentes')).getByText('2')).toBeVisible();
    expect(within(valorDe('Bloqueadas')).getByText('1')).toBeVisible();
    expect(within(valorDe('Receita mensal recorrente')).getByText(/598,80/u)).toBeVisible();
    expect(within(valorDe('Pedidos na plataforma')).getByText('4321')).toBeVisible();
    expect(screen.getByText('Soma das mensalidades das lojas ativas.')).toBeVisible();
    expect(screen.getByText('Todos os pedidos já feitos, em qualquer status.')).toBeVisible();
  });

  it('mantém os atalhos para Lojas e Planos', async () => {
    abrir([200, metricasPlataforma]);

    await screen.findByText('Receita mensal recorrente');
    expect(screen.getByRole('link', { name: /Veja as lojas/u })).toHaveAttribute('href', '/admin/lojas');
    expect(screen.getByRole('link', { name: /Defina os planos/u })).toHaveAttribute('href', '/admin/planos');
  });

  it('enquanto carrega, avisa e já mostra os atalhos', async () => {
    // As métricas nunca respondem: sem isso a resposta pode chegar antes da asserção e o teste oscila.
    const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin]);
    fetchSimulado.mockImplementationOnce(fetchSimulado.getMockImplementation()!);
    fetchSimulado.mockReturnValue(new Promise<Response>(() => undefined));
    render(
      <ProvedorSessao>
        <CascaAdmin>
          <InicioAdmin />
        </CascaAdmin>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Carregando as métricas…')).toBeVisible();
    expect(screen.getByRole('link', { name: /Veja as lojas/u })).toBeVisible();
  });

  it('na falha mostra a mensagem, os atalhos e Tentar de novo busca outra vez', async () => {
    const usuario = userEvent.setup();
    abrir(FALHA_DE_REDE, [200, metricasPlataforma]);

    await screen.findByText('Não foi possível abrir as métricas');
    expect(screen.getByRole('link', { name: /Defina os planos/u })).toBeVisible();

    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Receita mensal recorrente')).toBeVisible();
  });
});
