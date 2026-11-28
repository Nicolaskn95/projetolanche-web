import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { InicioPainel } from '@/componentes/painel/inicio-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista } from '../../apoio/autenticacao';
import { faturamentoNovembro, faturamentoOutubroSemPedidos } from '../../apoio/faturamento';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Faturamento do mês no início do painel (RF13; respostas E5-2 a E5-5). */

function abrirTela(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <InicioPainel />
      </CascaPainel>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

/** O campo de mês, depois que a primeira resposta preencheu o mês devolvido. */
async function campoMes() {
  const campo = await screen.findByLabelText('Mês');
  await vi.waitFor(() => expect(campo).toHaveValue('2026-11'));
  return campo;
}

describe('Faturamento no início do painel', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre sem mes na consulta e mostra o mês devolvido, sem perder a saudação', async () => {
    const fetchSimulado = abrirTela([200, faturamentoNovembro]);

    await campoMes();
    expect(chamadaFeita(fetchSimulado, 1).url).not.toContain('mes=');
    expect(screen.getByRole('heading', { level: 1, name: 'Olá, Zé' })).toBeVisible();
  });

  it('mostra o total do mês com faturamento, taxas de entrega, pedidos e ticket médio da resposta', async () => {
    abrirTela([200, faturamentoNovembro]);

    const total = await screen.findByRole('group', { name: 'Total do mês' });

    expect(within(total).getByText('Faturamento').nextElementSibling).toHaveTextContent('R$ 1.500,50');
    expect(within(total).getByText('Taxas de entrega').nextElementSibling).toHaveTextContent('R$ 40,00');
    expect(within(total).getByText('Pedidos').nextElementSibling).toHaveTextContent('12');
    expect(within(total).getByText('Ticket médio').nextElementSibling).toHaveTextContent('R$ 125,04');
    expect(screen.getByText(/incluídas no faturamento/)).toBeVisible();
    expect(screen.getByText(/Só pedidos concluídos, pela data de conclusão/)).toBeVisible();
  });

  it('mostra uma linha por dia, com dia, faturamento, pedidos e ticket médio, e sem coluna de taxas', async () => {
    abrirTela([200, faturamentoNovembro]);

    const tabela = await screen.findByRole('table', {
      name: 'Faturamento por dia',
    });
    const linhas = within(tabela).getAllByRole('row');

    expect(
      within(linhas[0])
        .getAllByRole('columnheader')
        .map((c) => c.textContent),
    ).toEqual(['Dia', 'Faturamento', 'Pedidos', 'Ticket médio']);
    expect(linhas).toHaveLength(31);
    expect(linhas[1]).toHaveTextContent('01/11R$ 0,000R$ 0,00');
    expect(linhas[5]).toHaveTextContent('05/11R$ 900,257R$ 128,60');
    expect(linhas[21]).toHaveTextContent('21/11R$ 600,255R$ 120,05');
  });

  it('trocar o mês chama a rota com o mês escolhido e mostra os zeros de um mês sem pedido', async () => {
    const fetchSimulado = abrirTela([200, faturamentoNovembro], [200, faturamentoOutubroSemPedidos]);
    const campo = await campoMes();

    await userEvent.clear(campo);
    await userEvent.type(campo, '2026-10');

    await vi.waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(32));
    expect(screen.getByRole('group', { name: 'Total do mês' })).toHaveTextContent('FaturamentoR$ 0,00');
    expect(chamadaFeita(fetchSimulado, 2).url).toContain('/api/painel/faturamento?mes=2026-10');
  });

  it('mês fora do formato mostra a mensagem do esquema e não chama a API', async () => {
    const fetchSimulado = abrirTela([200, faturamentoNovembro]);
    const campo = await campoMes();

    await userEvent.clear(campo);

    expect(await screen.findByText('Mês inválido. Use o formato AAAA-MM.')).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('erro da API mostra a mensagem e "Tentar de novo" busca outra vez', async () => {
    const fetchSimulado = abrirTela(
      [400, respostaErro('VALIDACAO', 'Mês inválido na API.')],
      [200, faturamentoNovembro],
    );

    expect(await screen.findByText('Mês inválido na API.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('table', { name: 'Faturamento por dia' })).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('falha de rede mostra o aviso de falha de envio', async () => {
    abrirTela(FALHA_DE_REDE);

    expect(await screen.findByText(/Confira sua conexão/)).toBeVisible();
  });

  it('enquanto carrega mostra o aviso de carregando', async () => {
    let liberar!: (resposta: Response) => void;
    const pendente = new Promise<Response>((resolver) => (liberar = resolver));
    vi.stubGlobal(
      'fetch',
      vi
        .fn<(url: URL, opcoes: RequestInit) => Promise<Response>>()
        .mockResolvedValueOnce(new Response(JSON.stringify(sessaoLojista), { status: 200 }))
        .mockReturnValueOnce(pendente),
    );
    render(
      <ProvedorSessao>
        <CascaPainel>
          <InicioPainel />
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Carregando o faturamento…')).toBeVisible();
    liberar(new Response(JSON.stringify(faturamentoNovembro), { status: 200 }));
    expect(await screen.findByRole('table', { name: 'Faturamento por dia' })).toBeVisible();
    expect(screen.queryByText('Carregando o faturamento…')).toBeNull();
  });

  it('resposta atrasada de um mês anterior não sobrescreve o mês escolhido por último', async () => {
    const respostas: Array<(r: Response) => void> = [];
    const pendente = () => new Promise<Response>((resolver) => respostas.push(resolver));
    vi.stubGlobal(
      'fetch',
      vi
        .fn<(url: URL, opcoes: RequestInit) => Promise<Response>>()
        .mockResolvedValueOnce(new Response(JSON.stringify(sessaoLojista), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(faturamentoNovembro), { status: 200 }))
        .mockImplementation(pendente),
    );
    render(
      <ProvedorSessao>
        <CascaPainel>
          <InicioPainel />
        </CascaPainel>
      </ProvedorSessao>,
    );
    const campo = await campoMes();

    fireEvent.change(campo, { target: { value: '2026-09' } });
    fireEvent.change(campo, { target: { value: '2026-10' } });
    respostas[1](new Response(JSON.stringify(faturamentoOutubroSemPedidos), { status: 200 }));
    const pedidosDoMes = async () =>
      within(await screen.findByRole('group', { name: 'Total do mês' })).getByText('Pedidos').nextElementSibling;
    await vi.waitFor(async () => expect(await pedidosDoMes()).toHaveTextContent('0'));
    respostas[0](new Response(JSON.stringify(faturamentoNovembro), { status: 200 }));

    await new Promise((resolver) => setTimeout(resolver, 20));
    expect(await pedidosDoMes()).toHaveTextContent('0');
    expect(screen.getByLabelText('Mês')).toHaveValue('2026-10');
  });
});
