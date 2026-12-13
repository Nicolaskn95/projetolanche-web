import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ZonaEntrega } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaEntrega } from '@/componentes/painel/entrega/tela-entrega';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  FALHA_DE_REDE,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { configuracaoBairroVazia, zonaCentro, zonaMooca } from '../../../apoio/entregas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Zonas de entrega em /painel/entrega (RF11). */

async function abrirTela(zonas: readonly ZonaEntrega[], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { zonas }], [200, configuracaoBairroVazia], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaEntrega />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Novo bairro' });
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

const formularioNovo = () => screen.getByRole('form', { name: 'Novo bairro' });
const linha = (nome: string) => screen.getByRole('listitem', { name: nome });
const botao = (nome: string) => screen.getByRole('button', { name: nome });

const CEP = '01001000';
const cepDe = (bairro: string | null, cidade = 'São Paulo'): RespostaSimulada => [
  200,
  { situacao: 'encontrado', endereco: { cep: CEP, logradouro: null, bairro, cidade, uf: 'SP' } },
];

const campoDe = (formulario: HTMLElement, rotulo: string) => within(formulario).getByLabelText(rotulo);

/** O CEP, que traz a cidade e o bairro (a resposta dele vem antes da do salvar), e a taxa. */
async function preencher(formulario: HTMLElement, { bairro, taxa }: { readonly bairro: string; readonly taxa: string }) {
  await userEvent.clear(campoDe(formulario, 'CEP'));
  await userEvent.type(campoDe(formulario, 'CEP'), CEP);
  await waitFor(() => expect(campoDe(formulario, 'Bairro')).toHaveValue(bairro));
  await userEvent.clear(campoDe(formulario, 'Taxa de entrega'));
  if (taxa !== '') {
    await userEvent.type(campoDe(formulario, 'Taxa de entrega'), taxa);
  }
}

describe('TelaEntrega: lista', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('o formulário gruda abaixo da barra de cima (R4-17): 64 px da barra mais 24 px de respiro', async () => {
    await abrirTela([]);

    expect(screen.getByRole('form', { name: 'Novo bairro' }).closest('section')).toHaveClass('lg:sticky', 'lg:top-22');
  });

  it('mostra cada bairro na ordem da API, com a cidade e a taxa, e a taxa zero como grátis', async () => {
    await abrirTela([zonaCentro, zonaMooca]);

    const itens = within(screen.getByRole('list', { name: 'Bairros atendidos' })).getAllByRole('listitem');
    expect(itens.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Centro, São Paulo',
      'Mooca, São Paulo',
    ]);
    expect(within(linha('Centro, São Paulo')).getByText('R$ 5,00')).toBeInTheDocument();
    expect(within(linha('Mooca, São Paulo')).getByText('Grátis')).toBeInTheDocument();
    // Ao abrir a tela o foco não salta para o formulário: só depois de criar um bairro.
    expect(within(formularioNovo()).getByLabelText('CEP')).not.toHaveFocus();
  });

  it('sem zonas, diz que nenhum bairro recebe entrega', async () => {
    await abrirTela([]);

    expect(screen.getByText('Nenhum bairro cadastrado')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Bairros atendidos' })).toBeNull();
  });

  it('sem conseguir buscar as zonas, mostra a mensagem e deixa tentar de novo', async () => {
    simularRespostasApi([200, sessaoLojista], FALHA_DE_REDE, [200, configuracaoBairroVazia], [200, { zonas: [zonaCentro] }], [200, configuracaoBairroVazia]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaEntrega />
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('listitem', { name: 'Centro, São Paulo' })).toBeInTheDocument();
  });
});

describe('TelaEntrega: novo bairro', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia a taxa digitada em reais como centavos e põe na lista a zona que a API devolveu', async () => {
    const devolvida = { ...zonaCentro, cidade: 'São Paulo', bairro: 'Centro', taxa: 450 };
    const fetchSimulado = await abrirTela([], cepDe('Centro'), [201, devolvida], [200, { zonas: [devolvida] }], [200, configuracaoBairroVazia]);

    await preencher(formularioNovo(), { bairro: 'Centro', taxa: '450' });
    await userEvent.click(botao('Adicionar bairro'));

    expect(envio(fetchSimulado, 3)).toMatchObject({ caminho: `/api/painel/loja/cep/${CEP}`, metodo: 'GET' });
    expect(envio(fetchSimulado, 4)).toEqual({
      caminho: '/api/painel/zonas-entrega',
      metodo: 'POST',
      corpo: { cidade: 'São Paulo', bairro: 'Centro', taxa: 450 },
    });
    expect(await screen.findByRole('listitem', { name: 'Centro, São Paulo' })).toHaveTextContent('R$ 4,50');
    expect(screen.getByText('Centro, São Paulo agora recebe entrega.')).toHaveAttribute('role', 'status');
    const campos = within(formularioNovo());
    expect(campos.getByLabelText('CEP')).toHaveValue('');
    expect(campos.getByLabelText('Cidade')).toHaveValue('');
    expect(campos.getByLabelText('Bairro')).toHaveValue('');
    expect(campos.getByLabelText('Taxa de entrega')).toHaveValue('');
    expect(campos.getByLabelText('CEP')).toHaveFocus();
  });

  it('depois de criar, busca a lista de novo e mostra na ordem da API', async () => {
    const mooca = { ...zonaMooca, bairro: 'Mooca' };
    const fetchSimulado = await abrirTela([zonaCentro], cepDe('Mooca'), [201, mooca], [200, { zonas: [mooca, zonaCentro] }], [200, configuracaoBairroVazia]);

    await preencher(formularioNovo(), { bairro: 'Mooca', taxa: '0' });
    await userEvent.click(botao('Adicionar bairro'));

    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(7));
    expect(envio(fetchSimulado, 5)).toMatchObject({ caminho: '/api/painel/zonas-entrega', metodo: 'GET' });
    const nomes = within(screen.getByRole('list', { name: 'Bairros atendidos' }))
      .getAllByRole('listitem')
      .map((item) => item.getAttribute('aria-label'));
    expect(nomes).toEqual(['Mooca, São Paulo', 'Centro, São Paulo']);
  });

  it.each(['0', '000'])('aceita a taxa "%s" como entrega grátis, enviando zero', async (taxa) => {
    const fetchSimulado = await abrirTela([], cepDe('Mooca'), [201, zonaMooca], [200, { zonas: [zonaMooca] }], [200, configuracaoBairroVazia]);

    await preencher(formularioNovo(), { bairro: 'Mooca', taxa });
    await userEvent.click(botao('Adicionar bairro'));

    expect(envio(fetchSimulado, 4).corpo).toEqual({ cidade: 'São Paulo', bairro: 'Mooca', taxa: 0 });
    expect(await screen.findByRole('listitem', { name: 'Mooca, São Paulo' })).toHaveTextContent('Grátis');
  });

  it('não envia com a taxa em branco: mostra o erro no campo e põe o foco nele', async () => {
    const fetchSimulado = await abrirTela([], cepDe('Mooca'));

    await preencher(formularioNovo(), { bairro: 'Mooca', taxa: '' });
    await userEvent.click(botao('Adicionar bairro'));

    const taxa = within(formularioNovo()).getByLabelText('Taxa de entrega');
    expect(taxa).toHaveAccessibleDescription(expect.stringContaining('Informe a taxa.'));
    expect(taxa).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });

  it('mostra no bairro a recusa de zona duplicada, com o foco nele', async () => {
    await abrirTela(
      [zonaCentro],
      cepDe('Centro'),
      [409, respostaErro('ZONA_ENTREGA_DUPLICADA', 'Este bairro já está cadastrado nesta cidade.')],
    );

    await preencher(formularioNovo(), { bairro: 'Centro', taxa: '300' });
    await userEvent.click(botao('Adicionar bairro'));

    const bairro = within(formularioNovo()).getByLabelText('Bairro');
    expect(await screen.findByText('Este bairro já está cadastrado nesta cidade.')).toBeInTheDocument();
    expect(bairro).toHaveAccessibleDescription(expect.stringContaining('Este bairro já está cadastrado nesta cidade.'));
    expect(bairro).toHaveFocus();
    expect(within(screen.getByRole('list', { name: 'Bairros atendidos' })).getAllByRole('listitem')).toHaveLength(1);
  });

  it('sem CEP e sem taxa não envia: pede os dois, com o foco no CEP', async () => {
    const fetchSimulado = await abrirTela([]);

    await userEvent.click(botao('Adicionar bairro'));

    expect(campoDe(formularioNovo(), 'CEP')).toHaveAccessibleDescription(expect.stringContaining('Informe um CEP do bairro.'));
    expect(campoDe(formularioNovo(), 'Taxa de entrega')).toHaveAccessibleDescription(expect.stringContaining('Informe a taxa.'));
    expect(campoDe(formularioNovo(), 'CEP')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('o campo da taxa mostra o que se digita como dinheiro, da direita para a esquerda', async () => {
    await abrirTela([]);

    await userEvent.type(within(formularioNovo()).getByLabelText('Taxa de entrega'), 'a750');

    expect(within(formularioNovo()).getByLabelText('Taxa de entrega')).toHaveValue('R$ 7,50');
  });
});

describe('TelaEntrega: bairro pelo CEP (R6-13)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const campo = (rotulo: string) => campoDe(formularioNovo(), rotulo);
  const digitarCep = (texto: string) => userEvent.type(campo('CEP'), texto);

  it('a cidade e o bairro começam travados; o CEP os preenche e leva o foco à taxa', async () => {
    await abrirTela([], cepDe('Jardim Santa Rosália', 'Sorocaba'));
    expect(campo('Cidade')).toHaveAttribute('readonly');
    expect(campo('Bairro')).toHaveAttribute('readonly');
    expect(campo('CEP')).toHaveAccessibleDescription('De qualquer rua do bairro.');

    await digitarCep(CEP);

    await waitFor(() => expect(campo('Bairro')).toHaveValue('Jardim Santa Rosália'));
    expect(campo('Cidade')).toHaveValue('Sorocaba');
    expect(campo('Bairro')).toHaveAttribute('readonly');
    expect(campo('Taxa de entrega')).toHaveFocus();
  });

  it('mudar o CEP tira a cidade e o bairro do anterior', async () => {
    await abrirTela([], cepDe('Centro'));
    await digitarCep(CEP);
    await waitFor(() => expect(campo('Bairro')).toHaveValue('Centro'));

    await userEvent.type(campo('CEP'), '{Backspace}');

    expect(campo('Cidade')).toHaveValue('');
    expect(campo('Bairro')).toHaveValue('');
  });

  it('CEP sem bairro (da cidade toda): só o bairro se digita, e a cidade continua travada', async () => {
    const fetchSimulado = await abrirTela([], cepDe(null, 'Iguape'), [201, zonaMooca], [200, { zonas: [zonaMooca] }], [200, configuracaoBairroVazia]);
    await digitarCep(CEP);

    expect(await screen.findByText('Este CEP vale para a cidade toda e não traz o bairro. Digite o bairro.')).toBeVisible();
    expect(campo('Cidade')).toHaveValue('Iguape');
    expect(campo('Cidade')).toHaveAttribute('readonly');
    expect(campo('Bairro')).not.toHaveAttribute('readonly');
    expect(campo('Bairro')).toHaveFocus();
    await userEvent.type(campo('Bairro'), 'Rocio');
    await userEvent.type(campo('Taxa de entrega'), '500');
    await userEvent.click(botao('Adicionar bairro'));
    expect(envio(fetchSimulado, 4).corpo).toEqual({ cidade: 'Iguape', bairro: 'Rocio', taxa: 500 });
  });

  it('depois de um CEP sem bairro, outro CEP trava o bairro de novo', async () => {
    await abrirTela([], cepDe(null), cepDe('Mooca'));
    await digitarCep(CEP);
    await screen.findByText(/vale para a cidade toda/u);

    await userEvent.type(campo('CEP'), '{Backspace}');
    expect(campo('Bairro')).toHaveAttribute('readonly');
    expect(screen.queryByText(/vale para a cidade toda/u)).toBeNull();
    await digitarCep('1');

    await waitFor(() => expect(campo('Bairro')).toHaveValue('Mooca'));
    expect(campo('Bairro')).toHaveAttribute('readonly');
  });

  it.each([
    ['nao_encontrado', 'CEP não encontrado. Confira o número ou digite a cidade e o bairro.'],
    ['indisponivel', 'Não foi possível consultar o CEP agora. Digite a cidade e o bairro.'],
  ])('%s: avisa e libera a digitação, para o lojista não ficar parado', async (situacao, aviso) => {
    const fetchSimulado = await abrirTela([], [200, { situacao }], [201, zonaMooca], [200, { zonas: [zonaMooca] }], [200, configuracaoBairroVazia]);
    await digitarCep(CEP);

    expect(await screen.findByText(aviso)).toBeVisible();
    await userEvent.click(botao('Adicionar bairro'));
    expect(screen.getByText('Informe a cidade.')).toBeVisible();
    expect(screen.getByText('Informe o bairro.')).toBeVisible();
    await userEvent.type(campo('Cidade'), 'São Paulo');
    expect(screen.queryByText('Informe a cidade.')).toBeNull();
    await userEvent.type(campo('Bairro'), 'Mooca');
    await userEvent.type(campo('Taxa de entrega'), '0');
    await userEvent.click(botao('Adicionar bairro'));
    expect(envio(fetchSimulado, 4).corpo).toEqual({ cidade: 'São Paulo', bairro: 'Mooca', taxa: 0 });
  });

  it('enquanto consulta, diz que está consultando', async () => {
    const fetchSimulado = await abrirTela([]);
    fetchSimulado.mockReturnValueOnce(new Promise<Response>(() => undefined));

    await digitarCep(CEP);

    expect(screen.getByText('Consultando o CEP…')).toBeVisible();
  });
});

describe('TelaEntrega: editar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre a zona com o que ela tem, envia a troca e mostra o que a API devolveu', async () => {
    const devolvida = { ...zonaCentro, bairro: 'Centro Histórico', taxa: 700 };
    const fetchSimulado = await abrirTela(
      [zonaCentro, zonaMooca],
      cepDe('Centro Histórico'),
      [200, devolvida],
      [200, { zonas: [devolvida, zonaMooca] }],
      [200, configuracaoBairroVazia],
    );

    await userEvent.click(botao('Editar Centro, São Paulo'));
    const formulario = screen.getByRole('form', { name: 'Editar Centro, São Paulo' });
    const campos = within(formulario);
    expect(campos.getByLabelText('Cidade')).toHaveValue('São Paulo');
    expect(campos.getByLabelText('Bairro')).toHaveValue('Centro');
    expect(campos.getByLabelText('Taxa de entrega')).toHaveValue('R$ 5,00');
    expect(campos.getByLabelText('CEP')).toHaveValue('');
    expect(campos.getByLabelText('CEP')).toHaveAccessibleDescription('Só para trocar o bairro.');
    expect(campos.getByLabelText('Taxa de entrega')).toHaveFocus();

    await preencher(formulario, { bairro: 'Centro Histórico', taxa: '700' });
    await userEvent.click(campos.getByRole('button', { name: 'Salvar bairro' }));

    expect(envio(fetchSimulado, 4)).toEqual({
      caminho: `/api/painel/zonas-entrega/${zonaCentro.id}`,
      metodo: 'PUT',
      corpo: { cidade: 'São Paulo', bairro: 'Centro Histórico', taxa: 700 },
    });
    const salva = await screen.findByRole('listitem', { name: 'Centro Histórico, São Paulo' });
    expect(salva).toHaveTextContent('R$ 7,00');
    expect(within(salva).getByRole('button', { name: 'Editar Centro Histórico, São Paulo' })).toHaveFocus();
    expect(screen.getByText('Centro Histórico, São Paulo foi salvo.')).toBeInTheDocument();
  });

  it('mudar só a taxa não pede o CEP: vai o bairro que a zona já tinha', async () => {
    const devolvida = { ...zonaCentro, taxa: 700 };
    const fetchSimulado = await abrirTela([zonaCentro], [200, devolvida], [200, { zonas: [devolvida] }], [200, configuracaoBairroVazia]);
    await userEvent.click(botao('Editar Centro, São Paulo'));
    const formulario = screen.getByRole('form', { name: 'Editar Centro, São Paulo' });

    // Um CEP pela metade não apaga o bairro da zona.
    await userEvent.type(campoDe(formulario, 'CEP'), '010');
    expect(campoDe(formulario, 'Bairro')).toHaveValue('Centro');
    await userEvent.clear(campoDe(formulario, 'Taxa de entrega'));
    await userEvent.type(campoDe(formulario, 'Taxa de entrega'), '700');
    await userEvent.click(botao('Salvar bairro'));

    expect(envio(fetchSimulado, 3).corpo).toEqual({ cidade: 'São Paulo', bairro: 'Centro', taxa: 700 });
  });

  it('cancelar fecha a edição sem enviar e devolve o foco ao botão', async () => {
    const fetchSimulado = await abrirTela([zonaCentro]);

    await userEvent.click(botao('Editar Centro, São Paulo'));
    await userEvent.click(botao('Cancelar'));

    expect(screen.queryByRole('form', { name: 'Editar Centro, São Paulo' })).toBeNull();
    expect(botao('Editar Centro, São Paulo')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('mostra no bairro a recusa de zona duplicada e continua editando', async () => {
    await abrirTela(
      [zonaCentro, zonaMooca],
      cepDe('Mooca'),
      [409, respostaErro('ZONA_ENTREGA_DUPLICADA', 'Este bairro já está cadastrado nesta cidade.')],
    );

    await userEvent.click(botao('Editar Centro, São Paulo'));
    const formulario = screen.getByRole('form', { name: 'Editar Centro, São Paulo' });
    await preencher(formulario, { bairro: 'Mooca', taxa: '500' });
    await userEvent.click(within(formulario).getByRole('button', { name: 'Salvar bairro' }));

    expect(within(formulario).getByLabelText('Bairro')).toHaveAccessibleDescription(
      expect.stringContaining('Este bairro já está cadastrado nesta cidade.'),
    );
    expect(within(formulario).getByLabelText('Bairro')).toHaveFocus();
  });
});

describe('TelaEntrega: excluir', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pede confirmação, e cancelar não exclui', async () => {
    const fetchSimulado = await abrirTela([zonaCentro]);

    await userEvent.click(botao('Excluir Centro, São Paulo'));
    expect(within(linha('Centro, São Paulo')).getByText('Excluir este bairro?')).toBeInTheDocument();
    expect(botao('Cancelar')).toHaveFocus();

    await userEvent.click(botao('Cancelar'));

    expect(botao('Excluir Centro, São Paulo')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('confirmada, exclui a zona, tira da lista e anuncia', async () => {
    const fetchSimulado = await abrirTela([zonaCentro, zonaMooca], [204]);

    await userEvent.click(botao('Excluir Centro, São Paulo'));
    await userEvent.click(botao('Confirmar exclusão'));

    expect(envio(fetchSimulado, 3)).toEqual({
      caminho: `/api/painel/zonas-entrega/${zonaCentro.id}`,
      metodo: 'DELETE',
      corpo: undefined,
    });
    expect(await screen.findByText('Centro, São Paulo não recebe mais entrega.')).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'Centro, São Paulo' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Bairros atendidos' })).toHaveFocus();
  });

  it('recusada, mostra a mensagem da API e mantém a zona', async () => {
    await abrirTela(
      [zonaCentro],
      [404, respostaErro('ZONA_ENTREGA_NAO_ENCONTRADA', 'Este bairro não está mais cadastrado.')],
    );

    await userEvent.click(botao('Excluir Centro, São Paulo'));
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este bairro não está mais cadastrado.');
    expect(linha('Centro, São Paulo')).toBeInTheDocument();
    expect(botao('Excluir Centro, São Paulo')).toHaveFocus();
  });
});
