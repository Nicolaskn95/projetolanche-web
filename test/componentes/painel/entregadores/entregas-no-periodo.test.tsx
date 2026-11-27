import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaEntregadores } from '@/componentes/painel/entregadores/tela-entregadores';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  FALHA_DE_REDE,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { sessaoLojista } from '../../../apoio/autenticacao';
import { contagemNoPeriodo, entregadorJoao, entregadorPedro } from '../../../apoio/entregas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Contagem de entregas por entregador no período, em /painel/entregadores (RF28, E4-4 a, E4-5 a). */

// 01:30 UTC de 25/11 ainda é noite de 24/11 em São Paulo.
const AGORA = new Date('2026-11-25T01:30:00.000Z');

async function abrirTela(...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi(
    [200, sessaoLojista],
    [200, { entregadores: [entregadorJoao, entregadorPedro] }],
    ...depois,
  );
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaEntregadores agora={() => AGORA} />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Novo entregador' });
  return fetchSimulado;
}

function consultaDaChamada(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const url = new URL(chamadaFeita(fetchSimulado, indice).url);
  return { caminho: url.pathname, inicio: url.searchParams.get('dataInicio'), fim: url.searchParams.get('dataFim') };
}

const periodo = () => screen.getByRole('form', { name: 'Período das entregas' });
const inicial = () => within(periodo()).getByLabelText('Data inicial');
const final = () => within(periodo()).getByLabelText('Data final');

async function trocarDatas(dataInicio: string, dataFim: string) {
  for (const [campo, valor] of [
    [inicial(), dataInicio],
    [final(), dataFim],
  ] as const) {
    await userEvent.clear(campo);
    await userEvent.type(campo, valor);
  }
}

describe('Entregas no período', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre com hoje no fuso da loja e mostra a contagem que a rota devolveu', async () => {
    const fetchSimulado = await abrirTela([200, contagemNoPeriodo]);

    const lista = await screen.findByRole('list', { name: 'Entregas no período' });
    const itens = within(lista).getAllByRole('listitem');
    expect(itens[0]).toHaveTextContent('João Motoboy');
    expect(itens[0]).toHaveTextContent('7 entregas');
    expect(itens[1]).toHaveTextContent('Pedro Veloz');
    expect(itens[1]).toHaveTextContent('0 entregas');
    expect(screen.queryByText('Contando as entregas…')).toBeNull();
    expect(within(itens[0]).getByText('João Motoboy').className).not.toContain('text-texto-suave');
    expect(within(itens[1]).getByText('Pedro Veloz').className).toContain('text-texto-suave');
    expect(inicial()).toHaveValue('2026-11-24');
    expect(final()).toHaveValue('2026-11-24');
    expect(consultaDaChamada(fetchSimulado, 2)).toEqual({
      caminho: '/api/painel/entregadores/entregas',
      inicio: '2026-11-24',
      fim: '2026-11-24',
    });
  });

  it('usa o singular com uma entrega', async () => {
    const [joao, pedro] = contagemNoPeriodo.entregadores;
    await abrirTela([200, { ...contagemNoPeriodo, entregadores: [{ ...joao, entregasConcluidas: 1 }, pedro] }]);

    expect(await screen.findByText('1 entrega')).toBeInTheDocument();
  });

  it('trocar as datas consulta o novo período e mostra a nova contagem', async () => {
    const novo = {
      dataInicio: '2026-11-01',
      dataFim: '2026-11-24',
      entregadores: [{ ...contagemNoPeriodo.entregadores[0], entregasConcluidas: 42 }],
    };
    const fetchSimulado = await abrirTela([200, contagemNoPeriodo], [200, novo]);
    await screen.findByRole('list', { name: 'Entregas no período' });

    await trocarDatas('2026-11-01', '2026-11-24');
    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));

    expect(await screen.findByText('42 entregas')).toBeInTheDocument();
    expect(consultaDaChamada(fetchSimulado, 3)).toMatchObject({ inicio: '2026-11-01', fim: '2026-11-24' });
    expect(`${chamadaFeita(fetchSimulado, 3).url}`).not.toContain('tenantId');
  });

  it('depois de consultar, o botão continua livre para consultar outro período', async () => {
    const fetchSimulado = await abrirTela([200, contagemNoPeriodo], [200, contagemNoPeriodo], [200, contagemNoPeriodo]);
    await screen.findByRole('list', { name: 'Entregas no período' });

    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(4));
    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));

    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(5));
  });

  it('data final antes da inicial: mostra o erro em Data final e não chama a API', async () => {
    const fetchSimulado = await abrirTela([200, contagemNoPeriodo]);
    await screen.findByRole('list', { name: 'Entregas no período' });

    await trocarDatas('2026-11-24', '2026-11-20');
    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));

    expect(
      await within(periodo()).findByText('A data final não pode ser anterior à data inicial.'),
    ).toBeInTheDocument();
    expect(final()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('data apagada: mostra o erro de formato sem chamar a API', async () => {
    const fetchSimulado = await abrirTela([200, contagemNoPeriodo]);
    await screen.findByRole('list', { name: 'Entregas no período' });

    await userEvent.clear(inicial());
    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));

    expect(await within(periodo()).findByText('Data inválida. Use o formato AAAA-MM-DD.')).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('VALIDACAO do servidor mostra os detalhes no campo', async () => {
    await abrirTela(
      [200, contagemNoPeriodo],
      [
        400,
        {
          codigo: 'VALIDACAO',
          mensagem: 'Dados inválidos.',
          detalhes: [{ campo: 'dataFim', mensagem: 'Período fora do limite.' }],
        },
      ],
    );
    await screen.findByRole('list', { name: 'Entregas no período' });

    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));

    expect(await within(periodo()).findByText('Período fora do limite.')).toBeInTheDocument();
  });

  it('criar entregador lê a contagem de novo, no período já escolhido', async () => {
    const depois = { ...contagemNoPeriodo, dataInicio: '2026-11-01', dataFim: '2026-11-24' };
    const fetchSimulado = await abrirTela(
      [200, contagemNoPeriodo],
      [200, depois],
      [201, { ...entregadorJoao, id: 'd1b2c3d4e5f6a7b8c9d0e1f2', nome: 'Ana Rota' }],
      [200, depois],
    );
    await screen.findByRole('list', { name: 'Entregas no período' });
    await trocarDatas('2026-11-01', '2026-11-24');
    await userEvent.click(screen.getByRole('button', { name: 'Ver entregas' }));
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(4));

    const cadastro = screen.getByRole('form', { name: 'Novo entregador' });
    await userEvent.type(within(cadastro).getByLabelText('Nome'), 'Ana Rota');
    await userEvent.type(within(cadastro).getByLabelText('WhatsApp'), '11999998888');
    await userEvent.click(within(cadastro).getByRole('button', { name: 'Cadastrar entregador' }));

    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(6));
    expect(consultaDaChamada(fetchSimulado, 5)).toMatchObject({ inicio: '2026-11-01', fim: '2026-11-24' });
  });

  it('editar entregador lê a contagem de novo', async () => {
    const fetchSimulado = await abrirTela(
      [200, contagemNoPeriodo],
      [200, { ...entregadorJoao, nome: 'João Silva' }],
      [200, contagemNoPeriodo],
    );
    await screen.findByRole('list', { name: 'Entregas no período' });

    await userEvent.click(screen.getByRole('button', { name: 'Editar João Motoboy' }));
    const edicao = screen.getByRole('form', { name: 'Editar João Motoboy' });
    await userEvent.clear(within(edicao).getByLabelText('Nome'));
    await userEvent.type(within(edicao).getByLabelText('Nome'), 'João Silva');
    await userEvent.click(within(edicao).getByRole('button', { name: 'Salvar entregador' }));

    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(5));
    expect(consultaDaChamada(fetchSimulado, 4).caminho).toBe('/api/painel/entregadores/entregas');
  });

  it('falha ao contar: mostra o erro e deixa tentar de novo', async () => {
    const fetchSimulado = await abrirTela(FALHA_DE_REDE, [200, contagemNoPeriodo]);

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('list', { name: 'Entregas no período' })).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });
});
