import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Entregador } from '@/contratos';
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
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { contagemNoPeriodo, entregadorJoao, entregadorPedro } from '../../../apoio/entregas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Entregadores em /painel/entregadores (RF28). */

async function abrirTela(entregadores: readonly Entregador[], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { entregadores }], [200, contagemNoPeriodo], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaEntregadores />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Novo entregador' });
  // A leitura da contagem sai junto com a da lista: espera por ela para os mocks de uma chamada só não a pegarem.
  await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(3));
  return fetchSimulado;
}

/** A chamada `indice` sem contar as leituras da contagem de entregas (que têm testes próprios). */
function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const chamadas = fetchSimulado.mock.calls.map((_chamada, posicao) => chamadaFeita(fetchSimulado, posicao));
  const { url, opcoes } = chamadas.filter(({ url: endereco }) => !endereco.includes('/entregas?'))[indice];
  return {
    caminho: new URL(url).pathname,
    metodo: opcoes.method,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
  };
}

const formulario = () => screen.getByRole('form', { name: 'Novo entregador' });
const linha = (nome: string) => screen.getByRole('listitem', { name: nome });
const botao = (nome: string) => screen.getByRole('button', { name: nome });

async function preencher(nome: string, whatsapp: string) {
  const campos = within(formulario());
  await userEvent.clear(campos.getByLabelText('Nome'));
  await userEvent.clear(campos.getByLabelText('WhatsApp'));
  if (nome !== '') await userEvent.type(campos.getByLabelText('Nome'), nome);
  if (whatsapp !== '') await userEvent.type(campos.getByLabelText('WhatsApp'), whatsapp);
}

describe('TelaEntregadores: lista', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('o formulário gruda abaixo da barra de cima (R4-17): 64 px da barra mais 24 px de respiro', async () => {
    await abrirTela([]);

    expect(formulario().closest('[class~="lg:top-22"]')).toHaveClass('lg:sticky');
  });

  it('mostra cada entregador com o WhatsApp formatado e a situação', async () => {
    await abrirTela([entregadorJoao, entregadorPedro]);

    const itens = within(screen.getByRole('list', { name: 'Entregadores da loja' })).getAllByRole('listitem');
    expect(itens.map((item) => item.getAttribute('aria-label'))).toEqual(['João Motoboy', 'Pedro Veloz']);
    expect(linha('João Motoboy')).toHaveTextContent('(11) 98765-4321');
    expect(within(linha('João Motoboy')).getByText('Ativo')).toBeInTheDocument();
    expect(within(linha('João Motoboy')).getByText('João Motoboy').className).not.toContain('text-texto-suave');
    expect(linha('Pedro Veloz')).toHaveTextContent('(11) 3456-7890');
    expect(within(linha('Pedro Veloz')).getByText('Inativo')).toBeInTheDocument();
    expect(within(linha('Pedro Veloz')).getByText('Pedro Veloz').className).toContain('text-texto-suave');
    // Ao abrir a tela o foco não salta para o formulário: só depois de cadastrar um entregador.
    expect(within(formulario()).getByLabelText('Nome')).not.toHaveFocus();
  });

  it('sem entregadores, diz que nenhum foi cadastrado', async () => {
    await abrirTela([]);

    expect(screen.getByText('Nenhum entregador cadastrado.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Entregadores da loja' })).toBeNull();
  });

  it('sem conseguir buscar, mostra o aviso e deixa tentar de novo', async () => {
    simularRespostasApi([200, sessaoLojista], FALHA_DE_REDE, [200, { entregadores: [entregadorJoao] }]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaEntregadores />
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('listitem', { name: 'João Motoboy' })).toBeInTheDocument();
  });
});

describe('TelaEntregadores: cadastro', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia o WhatsApp só com dígitos e põe na lista o entregador como Ativo', async () => {
    const fetchSimulado = await abrirTela([], [201, entregadorJoao]);

    await preencher('  João Motoboy ', '(11) 98765-4321');
    await userEvent.click(botao('Cadastrar entregador'));

    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/api/painel/entregadores',
      metodo: 'POST',
      corpo: { nome: 'João Motoboy', whatsapp: '11987654321' },
    });
    expect(await screen.findByRole('listitem', { name: 'João Motoboy' })).toHaveTextContent('Ativo');
    expect(screen.getByText('João Motoboy foi cadastrado.')).toHaveAttribute('role', 'status');
    expect(within(formulario()).getByLabelText('Nome')).toHaveValue('');
    expect(within(formulario()).getByLabelText('Nome')).toHaveFocus();
  });

  it('não envia com WhatsApp inválido nem nome curto: mostra o motivo em cada campo', async () => {
    const fetchSimulado = await abrirTela([]);

    await preencher('J', '123');
    await userEvent.click(botao('Cadastrar entregador'));

    expect(within(formulario()).getByLabelText('Nome')).toHaveAccessibleDescription(
      expect.stringContaining('O nome deve ter pelo menos 2 caracteres.'),
    );
    expect(within(formulario()).getByLabelText('WhatsApp')).toHaveAccessibleDescription(
      expect.stringContaining('Telefone inválido. Informe DDD e número, apenas dígitos.'),
    );
    expect(within(formulario()).getByLabelText('Nome')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('mostra os detalhes por campo de uma recusa VALIDACAO do servidor', async () => {
    await abrirTela(
      [],
      [
        400,
        {
          ...respostaErro('VALIDACAO', 'Dados inválidos.'),
          detalhes: [{ campo: 'whatsapp', mensagem: 'DDD inexistente.' }],
        },
      ],
    );

    await preencher('João Motoboy', '00987654321');
    await userEvent.click(botao('Cadastrar entregador'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Dados inválidos.');
    expect(within(formulario()).getByLabelText('WhatsApp')).toHaveAccessibleDescription(
      expect.stringContaining('DDD inexistente.'),
    );
    expect(within(formulario()).getByLabelText('WhatsApp')).toHaveFocus();
  });

  it('trava o botão enquanto o cadastro está sendo enviado', async () => {
    let resolver!: (resposta: Response) => void;
    const fetchSimulado = await abrirTela([entregadorPedro]);
    fetchSimulado.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolver = resolve;
        }),
    );

    await preencher('João Motoboy', '11987654321');
    await userEvent.click(botao('Cadastrar entregador'));

    expect(botao('Salvando…')).toBeDisabled();

    resolver(new Response(JSON.stringify(entregadorJoao), { status: 201 }));
    const itens = within(await screen.findByRole('list', { name: 'Entregadores da loja' })).getAllByRole('listitem');
    expect(itens.map((item) => item.getAttribute('aria-label'))).toEqual(['Pedro Veloz', 'João Motoboy']);
  });
});

describe('TelaEntregadores: ativar e desativar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('desativa pela resposta da rota e troca o botão para Ativar', async () => {
    const fetchSimulado = await abrirTela([entregadorJoao], [200, { ...entregadorJoao, ativo: false }]);

    await userEvent.click(botao('Desativar João Motoboy'));

    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: `/api/painel/entregadores/${entregadorJoao.id}/ativo`,
      metodo: 'PATCH',
      corpo: { ativo: false },
    });
    expect(await within(linha('João Motoboy')).findByText('Inativo')).toBeInTheDocument();
    expect(botao('Ativar João Motoboy')).toBeInTheDocument();
    expect(screen.getByText('João Motoboy agora está inativo.')).toBeInTheDocument();
  });

  it('ativa um entregador inativo', async () => {
    const fetchSimulado = await abrirTela([entregadorPedro], [200, { ...entregadorPedro, ativo: true }]);

    await userEvent.click(botao('Ativar Pedro Veloz'));

    expect(envio(fetchSimulado, 2).corpo).toEqual({ ativo: true });
    expect(await within(linha('Pedro Veloz')).findByText('Ativo')).toBeInTheDocument();
    expect(botao('Desativar Pedro Veloz')).toBeInTheDocument();
    expect(screen.getByText('Pedro Veloz agora está ativo.')).toBeInTheDocument();
  });

  it('trava os botões da lista enquanto uma alteração está em andamento', async () => {
    let resolver!: (resposta: Response) => void;
    const fetchSimulado = await abrirTela([entregadorJoao, entregadorPedro]);
    fetchSimulado.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolver = resolve;
        }),
    );

    await userEvent.click(botao('Desativar João Motoboy'));

    expect(botao('Desativar João Motoboy')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Ativar Pedro Veloz')).toHaveAttribute('aria-disabled', 'true');

    resolver(new Response(JSON.stringify({ ...entregadorJoao, ativo: false }), { status: 200 }));
    expect(await within(linha('João Motoboy')).findByText('Inativo')).toBeInTheDocument();
    expect(botao('Ativar João Motoboy')).not.toHaveAttribute('aria-disabled');
  });

  it('entregador que não existe mais: mostra a mensagem e relê a lista', async () => {
    const fetchSimulado = await abrirTela(
      [entregadorJoao],
      [404, respostaErro('ENTREGADOR_NAO_ENCONTRADO', 'Entregador não encontrado.')],
      [200, { entregadores: [] }],
    );

    await userEvent.click(botao('Desativar João Motoboy'));

    expect(await screen.findByText('Entregador não encontrado.')).toBeInTheDocument();
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(5));
    expect(await screen.findByText('Nenhum entregador cadastrado.')).toBeInTheDocument();
  });
});

describe('TelaEntregadores: editar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const edicao = () => screen.getByRole('form', { name: 'Editar João Motoboy' });
  const salvo = { ...entregadorJoao, nome: 'João Silva', whatsapp: '11912345678' };

  it('abre com nome e WhatsApp atuais, envia só dígitos e atualiza a linha mantendo a situação', async () => {
    const fetchSimulado = await abrirTela([entregadorJoao], [200, salvo]);

    await userEvent.click(botao('Editar João Motoboy'));
    expect(within(edicao()).getByLabelText('Nome')).toHaveValue('João Motoboy');
    expect(within(edicao()).getByLabelText('WhatsApp')).toHaveValue('(11) 98765-4321');
    expect(within(edicao()).getByLabelText('Nome')).toHaveFocus();
    await userEvent.clear(within(edicao()).getByLabelText('Nome'));
    await userEvent.type(within(edicao()).getByLabelText('Nome'), 'João Silva');
    await userEvent.clear(within(edicao()).getByLabelText('WhatsApp'));
    await userEvent.type(within(edicao()).getByLabelText('WhatsApp'), '(11) 91234-5678');
    await userEvent.click(within(edicao()).getByRole('button', { name: 'Salvar entregador' }));

    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: `/api/painel/entregadores/${entregadorJoao.id}`,
      metodo: 'PUT',
      corpo: { nome: 'João Silva', whatsapp: '11912345678' },
    });
    const nova = await screen.findByRole('listitem', { name: 'João Silva' });
    expect(nova).toHaveTextContent('(11) 91234-5678');
    expect(within(nova).getByText('Ativo')).toBeInTheDocument();
    expect(within(nova).getByRole('button', { name: 'Editar João Silva' })).toHaveFocus();
    expect(screen.getByText('João Silva foi atualizado.')).toHaveAttribute('role', 'status');
  });

  it('cancelar fecha a edição sem chamar a API, e não existe botão de excluir', async () => {
    const fetchSimulado = await abrirTela([entregadorJoao]);

    await userEvent.click(botao('Editar João Motoboy'));
    await userEvent.click(botao('Cancelar'));

    expect(screen.queryByRole('form', { name: 'Editar João Motoboy' })).toBeNull();
    expect(botao('Editar João Motoboy')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole('button', { name: /excluir/i })).toBeNull();
  });

  it('não envia dados inválidos e mostra o motivo no campo', async () => {
    const fetchSimulado = await abrirTela([entregadorJoao]);

    await userEvent.click(botao('Editar João Motoboy'));
    await userEvent.clear(within(edicao()).getByLabelText('WhatsApp'));
    await userEvent.type(within(edicao()).getByLabelText('WhatsApp'), '123');
    await userEvent.click(botao('Salvar entregador'));

    expect(within(edicao()).getByLabelText('WhatsApp')).toHaveAccessibleDescription(
      expect.stringContaining('Telefone inválido.'),
    );
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('mostra os detalhes por campo de uma recusa VALIDACAO do servidor', async () => {
    await abrirTela(
      [entregadorJoao],
      [
        400,
        {
          ...respostaErro('VALIDACAO', 'Dados inválidos.'),
          detalhes: [{ campo: 'whatsapp', mensagem: 'DDD inexistente.' }],
        },
      ],
    );

    await userEvent.click(botao('Editar João Motoboy'));
    await userEvent.click(botao('Salvar entregador'));

    expect(await within(edicao()).findByRole('alert')).toHaveTextContent('Dados inválidos.');
    expect(within(edicao()).getByLabelText('WhatsApp')).toHaveAccessibleDescription(
      expect.stringContaining('DDD inexistente.'),
    );
  });

  it('ENTREGADOR_NAO_ENCONTRADO relê a lista e mostra a mensagem', async () => {
    const fetchSimulado = await abrirTela(
      [entregadorJoao],
      [404, respostaErro('ENTREGADOR_NAO_ENCONTRADO', 'Entregador não encontrado.')],
      [200, { entregadores: [] }],
    );

    await userEvent.click(botao('Editar João Motoboy'));
    await userEvent.click(botao('Salvar entregador'));

    expect(await screen.findByText('Nenhum entregador cadastrado.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Entregador não encontrado.');
    expect(envio(fetchSimulado, 3).metodo).toBe('GET');
  });

  it('trava o botão de salvar enquanto envia: toque duplo envia uma edição só', async () => {
    let resolver!: (resposta: Response) => void;
    const fetchSimulado = await abrirTela([entregadorJoao]);
    fetchSimulado.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolver = resolve;
        }),
    );

    await userEvent.click(botao('Editar João Motoboy'));
    await userEvent.click(botao('Salvar entregador'));

    expect(botao('Salvando…')).toBeDisabled();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
    resolver(new Response(JSON.stringify(salvo), { status: 200 }));
    expect(await screen.findByRole('listitem', { name: 'João Silva' })).toBeInTheDocument();
  });
});
