import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Plano } from '@/contratos';
import { CascaAdmin } from '@/componentes/admin/casca-admin';
import { TelaPlanos } from '@/componentes/admin/planos/tela-planos';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  FALHA_DE_REDE,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../apoio/api';
import { respostaErro, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { planoBasico, planoCompleto } from '../../apoio/planos';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Planos em /admin/planos (RF31). */

async function abrirTela(planos: readonly Plano[], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin], [200, { planos }], ...depois);
  render(
    <ProvedorSessao>
      <CascaAdmin>
        <TelaPlanos />
      </CascaAdmin>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Novo plano' });
  return fetchSimulado;
}

function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return {
    caminho: new URL(url).pathname,
    metodo: opcoes.method,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
  };
}

const formulario = () => screen.getByRole('form', { name: 'Novo plano' });
const linha = (nome: string) => screen.getByRole('listitem', { name: nome });
const botao = (nome: string) => screen.getByRole('button', { name: nome });
const campo = (rotulo: string, onde: HTMLElement = formulario()) => within(onde).getByLabelText(rotulo);

async function preencher(valores: Record<string, string>, onde?: HTMLElement) {
  for (const [rotulo, texto] of Object.entries(valores)) {
    await userEvent.clear(campo(rotulo, onde));
    if (texto !== '') await userEvent.type(campo(rotulo, onde), texto);
  }
}

describe('TelaPlanos: lista', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra nome, valor mensal em reais e situação de cada plano, na ordem da API', async () => {
    await abrirTela([planoBasico, planoCompleto]);

    const itens = within(screen.getByRole('list', { name: 'Planos' })).getAllByRole('listitem');
    expect(itens.map((item) => item.getAttribute('aria-label'))).toEqual(['Básico', 'Completo']);
    expect(linha('Básico')).toHaveTextContent(/R\$.49,90/);
    expect(within(linha('Básico')).getByText('Ativo')).toBeInTheDocument();
    expect(linha('Completo')).toHaveTextContent(/R\$.99,00/);
    expect(within(linha('Completo')).getByText('Inativo')).toBeInTheDocument();
    expect(within(linha('Completo')).getByText('Completo').className).toContain('text-texto-suave');
    expect(within(linha('Básico')).getByText('Básico').className).not.toContain('text-texto-suave');
    expect(campo('Nome do plano')).not.toHaveFocus();
  });

  it('sem planos, diz que nenhum foi cadastrado', async () => {
    await abrirTela([]);

    expect(screen.getByText('Nenhum plano cadastrado.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Planos' })).toBeNull();
  });

  it('sem conseguir buscar, mostra o aviso e deixa tentar de novo', async () => {
    simularRespostasApi([200, sessaoSuperAdmin], FALHA_DE_REDE, [200, { planos: [planoBasico] }]);
    render(
      <ProvedorSessao>
        <CascaAdmin>
          <TelaPlanos />
        </CascaAdmin>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('listitem', { name: 'Básico' })).toBeInTheDocument();
  });
});

describe('TelaPlanos: criar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia o valor digitado em reais como centavos, acrescenta o plano e deixa o formulário pronto para outro', async () => {
    const fetchSimulado = await abrirTela([], [201, planoBasico]);

    await preencher({ 'Nome do plano': 'Básico', 'Valor mensal': '4990' });
    await userEvent.click(botao('Cadastrar plano'));

    await screen.findByRole('listitem', { name: 'Básico' });
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/api/admin/planos',
      metodo: 'POST',
      corpo: { nome: 'Básico', valorMensal: 4990 },
    });
    expect(screen.getByText('Básico foi cadastrado.')).toBeInTheDocument();
    expect(campo('Nome do plano')).toHaveValue('');
    expect(campo('Nome do plano')).toHaveFocus();
  });

  it('valida pelo contrato antes de enviar, com a mensagem de cada campo, e foca o primeiro com erro', async () => {
    const fetchSimulado = await abrirTela([]);

    await userEvent.click(botao('Cadastrar plano'));

    expect(await within(formulario()).findByText('Informe o nome do plano.')).toBeInTheDocument();
    expect(within(formulario()).getByText('Informe o valor mensal.')).toBeInTheDocument();
    expect(campo('Nome do plano')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('mostra os detalhes por campo de uma VALIDACAO do servidor', async () => {
    await abrirTela(
      [],
      [
        400,
        {
          codigo: 'VALIDACAO',
          mensagem: 'Dados inválidos.',
          detalhes: [{ campo: 'nome', mensagem: 'O servidor não aceitou o nome.' }],
        },
      ],
    );

    await preencher({ 'Nome do plano': 'Básico', 'Valor mensal': '1000' });
    await userEvent.click(botao('Cadastrar plano'));

    expect(await within(formulario()).findByText('O servidor não aceitou o nome.')).toBeInTheDocument();
  });
});

describe('TelaPlanos: editar e alterar situação', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('edita na própria linha, mostrando o valor em reais, e envia centavos', async () => {
    const editado = { ...planoBasico, nome: 'Básico Plus', valorMensal: 5990 };
    const fetchSimulado = await abrirTela([planoBasico], [200, editado]);

    await userEvent.click(botao('Editar Básico'));
    const edicao = screen.getByRole('form', { name: 'Editar Básico' });
    expect(campo('Valor mensal', edicao)).toHaveValue('R$ 49,90');
    await preencher({ 'Nome do plano': 'Básico Plus', 'Valor mensal': '5990' }, edicao);
    await userEvent.click(within(edicao).getByRole('button', { name: 'Salvar plano' }));

    await screen.findByRole('listitem', { name: 'Básico Plus' });
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: `/api/admin/planos/${planoBasico.id}`,
      metodo: 'PUT',
      corpo: { nome: 'Básico Plus', valorMensal: 5990 },
    });
    expect(screen.getByText('Básico Plus foi atualizado.')).toBeInTheDocument();
    expect(botao('Editar Básico Plus')).toHaveFocus();
  });

  it('Cancelar fecha a edição sem enviar nada e devolve o foco ao botão Editar', async () => {
    const fetchSimulado = await abrirTela([planoBasico]);

    await userEvent.click(botao('Editar Básico'));
    await userEvent.click(botao('Cancelar'));

    expect(screen.queryByRole('form', { name: 'Editar Básico' })).toBeNull();
    expect(botao('Editar Básico')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('desativa um plano ativo e ativa um inativo, anunciando o resultado', async () => {
    const fetchSimulado = await abrirTela(
      [planoBasico, planoCompleto],
      [200, { ...planoBasico, ativo: false }],
      [200, { ...planoCompleto, ativo: true }],
    );

    await userEvent.click(botao('Desativar Básico'));
    await screen.findByText('Básico agora está inativo.');
    expect(within(linha('Básico')).getByText('Inativo')).toBeInTheDocument();
    await userEvent.click(botao('Ativar Completo'));
    await screen.findByText('Completo agora está ativo.');

    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: `/api/admin/planos/${planoBasico.id}/ativo`,
      metodo: 'PATCH',
      corpo: { ativo: false },
    });
    expect(envio(fetchSimulado, 3).corpo).toEqual({ ativo: true });
  });

  it('PLANO_NAO_ENCONTRADO ao alterar a situação relê a lista e mostra a mensagem', async () => {
    const fetchSimulado = await abrirTela(
      [planoBasico, planoCompleto],
      [404, respostaErro('PLANO_NAO_ENCONTRADO', 'Plano não encontrado.')],
      [200, { planos: [planoCompleto] }],
    );

    await userEvent.click(botao('Desativar Básico'));

    expect(await screen.findByText('Plano não encontrado.')).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByRole('listitem', { name: 'Básico' })).toBeNull());
    expect(envio(fetchSimulado, 3).caminho).toBe('/api/admin/planos');
  });

  it('PLANO_NAO_ENCONTRADO ao editar fecha a edição, relê a lista e mostra a mensagem', async () => {
    await abrirTela(
      [planoBasico],
      [404, respostaErro('PLANO_NAO_ENCONTRADO', 'Plano não encontrado.')],
      [200, { planos: [] }],
    );

    await userEvent.click(botao('Editar Básico'));
    await userEvent.click(within(screen.getByRole('form', { name: 'Editar Básico' })).getByRole('button', { name: 'Salvar plano' }));

    expect(await screen.findByText('Plano não encontrado.')).toBeInTheDocument();
    expect(await screen.findByText('Nenhum plano cadastrado.')).toBeInTheDocument();
  });
});
