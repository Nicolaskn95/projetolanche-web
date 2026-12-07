import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, type RespostaSimulada } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { entradaDadosLoja, lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Tela Loja, Contato e endereço: máscaras, número do endereço e endereço pelo CEP (itens 10 e 12 da rc.3). */

async function abrirTela(loja: LojaPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, loja], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaLoja />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Contato e endereço' });
  return fetchSimulado;
}

const formulario = () => within(screen.getByRole('form', { name: 'Contato e endereço' }));
const campo = (rotulo: string) => formulario().getByLabelText(rotulo);
const salvar = () => userEvent.click(formulario().getByRole('button', { name: 'Salvar dados' }));

function consultaFeita(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado, indice);
  return { caminho: new URL(url).pathname, metodo: opcoes.method, token: cabecalhos.get('Authorization') };
}

function corpoDoEnvio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  return JSON.parse(String(chamadaFeita(fetchSimulado, indice).opcoes.body)) as { telefone: string; endereco: Record<string, unknown> };
}

const encontrado = {
  situacao: 'encontrado',
  endereco: { cep: '01310100', logradouro: 'Avenida Paulista', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP' },
} as const;

describe('Contato e endereço: máscaras', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('o telefone e o CEP aparecem com máscara e vão só com os dígitos', async () => {
    const fetchSimulado = await abrirTela(lojaRecemCriada, [200, { situacao: 'indisponivel' }], [200, lojaPreenchida]);

    await userEvent.type(campo('Nome da loja'), 'Lanche do Zé');
    await userEvent.type(campo('Telefone'), '11987654321');
    await userEvent.type(campo('CEP'), '01310100');
    await userEvent.type(campo('Número'), '1000');
    await userEvent.type(campo('Rua'), 'Avenida Paulista');
    await userEvent.type(campo('Bairro'), 'Bela Vista');
    await userEvent.type(campo('Cidade'), 'São Paulo');
    await userEvent.type(campo('UF'), 'SP');
    expect(campo('Telefone')).toHaveValue('(11) 98765-4321');
    expect(campo('CEP')).toHaveValue('01310-100');
    await salvar();

    await formulario().findByText('Dados salvos.');
    expect(corpoDoEnvio(fetchSimulado, 3)).toMatchObject({ telefone: '11987654321', endereco: { cep: '01310100' } });
  });

  it('colar o telefone com +55 e símbolos dá o mesmo valor', async () => {
    await abrirTela(lojaRecemCriada);
    await userEvent.click(campo('Telefone'));

    await userEvent.paste('+55 (11) 98765-4321');

    expect(campo('Telefone')).toHaveValue('(11) 98765-4321');
  });
});

describe('Contato e endereço: número do endereço', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('aceita só dígitos', async () => {
    await abrirTela(lojaRecemCriada);

    await userEvent.type(campo('Número'), '12b-3');

    expect(campo('Número')).toHaveValue('123');
  });

  it('"Sem número" desabilita o campo e envia S/N', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await userEvent.click(formulario().getByRole('checkbox', { name: 'Sem número' }));
    expect(campo('Número')).toBeDisabled();
    expect(campo('Número')).toHaveValue('');
    await salvar();

    await formulario().findByText('Dados salvos.');
    expect(corpoDoEnvio(fetchSimulado, 2).endereco).toMatchObject({ numero: 'S/N' });
  });

  it('endereço salvo com número fora do formato volta com o campo vazio e recusa o envio até corrigir', async () => {
    const antiga = { ...lojaPreenchida, endereco: { ...entradaDadosLoja.endereco, numero: '12-B', complemento: null } };
    const fetchSimulado = await abrirTela(antiga, [200, antiga]);

    expect(campo('Número')).toHaveValue('');
    expect(formulario().getByRole('checkbox', { name: 'Sem número' })).not.toBeChecked();
    await salvar();

    expect(campo('Número')).toHaveAccessibleDescription(expect.stringContaining('Informe o número só com dígitos'));
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('S/N salvo volta com a caixa marcada', async () => {
    await abrirTela({ ...lojaPreenchida, endereco: { ...entradaDadosLoja.endereco, numero: 'S/N', complemento: null } });

    expect(formulario().getByRole('checkbox', { name: 'Sem número' })).toBeChecked();
    expect(campo('Número')).toBeDisabled();
  });
});

describe('Contato e endereço: preenchimento pelo CEP', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('com os 8 dígitos consulta o CEP, preenche rua, bairro, cidade e UF, leva o foco ao número e não mexe no complemento', async () => {
    const fetchSimulado = await abrirTela(lojaRecemCriada, [200, encontrado]);
    await userEvent.type(campo('Número'), '55');
    await userEvent.type(campo('Complemento'), 'Loja 2');

    await userEvent.type(campo('CEP'), '01310-100');

    await waitFor(() => expect(campo('Rua')).toHaveValue('Avenida Paulista'));
    expect(consultaFeita(fetchSimulado, 2)).toEqual({
      caminho: '/api/painel/loja/cep/01310100',
      metodo: 'GET',
      token: 'Bearer token-acesso-lojista',
    });
    expect(campo('Bairro')).toHaveValue('Bela Vista');
    expect(campo('Cidade')).toHaveValue('São Paulo');
    expect(campo('UF')).toHaveValue('SP');
    expect(campo('Número')).toHaveValue('55');
    expect(campo('Complemento')).toHaveValue('Loja 2');
    expect(campo('Número')).toHaveFocus();
  });

  it('rua ou bairro nulos no CEP mantêm o que já estava digitado', async () => {
    await abrirTela(lojaRecemCriada, [
      200,
      { situacao: 'encontrado', endereco: { ...encontrado.endereco, logradouro: null, bairro: null } },
    ]);
    await userEvent.type(campo('Rua'), 'Rua da Loja');
    await userEvent.type(campo('Bairro'), 'Centro');

    await userEvent.type(campo('CEP'), '01310100');

    await waitFor(() => expect(campo('Cidade')).toHaveValue('São Paulo'));
    expect(campo('Rua')).toHaveValue('Rua da Loja');
    expect(campo('Bairro')).toHaveValue('Centro');
  });

  it('CEP não encontrado avisa e deixa preencher à mão', async () => {
    await abrirTela(lojaRecemCriada, [200, { situacao: 'nao_encontrado' }]);

    await userEvent.type(campo('CEP'), '01310100');

    expect(await screen.findByText('CEP não encontrado. Preencha o endereço.')).toBeVisible();
    await userEvent.type(campo('Rua'), 'Rua Nova');
    expect(campo('Rua')).toHaveValue('Rua Nova');
  });

  it.each([
    ['serviço indisponível', [200, { situacao: 'indisponivel' }] as RespostaSimulada],
    ['falha da requisição', [500, respostaErro('ERRO_INTERNO', 'Mensagem da API.')] as RespostaSimulada],
  ])('%s avisa que não foi possível consultar', async (_nome, resposta) => {
    await abrirTela(lojaRecemCriada, resposta);

    await userEvent.type(campo('CEP'), '01310100');

    expect(await screen.findByText('Não foi possível consultar o CEP agora. Preencha o endereço.')).toBeVisible();
  });

  it('mostra que está consultando enquanto o servidor não responde', async () => {
    await abrirTela(lojaRecemCriada);
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));

    await userEvent.type(campo('CEP'), '01310100');

    expect(screen.getByText('Consultando o CEP…')).toBeVisible();
  });

  it('não consulta antes dos 8 dígitos nem repete a mesma consulta', async () => {
    const fetchSimulado = await abrirTela(lojaRecemCriada, [200, encontrado]);

    await userEvent.type(campo('CEP'), '0131010');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    await userEvent.type(campo('CEP'), '0');
    await waitFor(() => expect(campo('Rua')).toHaveValue('Avenida Paulista'));
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    await userEvent.click(campo('CEP'));
    await userEvent.keyboard('{End}9{Backspace}');

    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('abrir a tela com o CEP já salvo não consulta', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    expect(campo('CEP')).toHaveValue('01310-100');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('o endereço continua editável e o salvar usa o que está na tela', async () => {
    const fetchSimulado = await abrirTela(lojaRecemCriada, [200, encontrado], [200, lojaPreenchida]);
    await userEvent.type(campo('Nome da loja'), 'Lanche do Zé');
    await userEvent.type(campo('Telefone'), '11987654321');
    await userEvent.type(campo('CEP'), '01310100');
    await waitFor(() => expect(campo('Rua')).toHaveValue('Avenida Paulista'));
    await userEvent.clear(campo('Rua'));
    await userEvent.type(campo('Rua'), 'Rua Corrigida');
    await userEvent.type(campo('Número'), '8');

    await salvar();

    await formulario().findByText('Dados salvos.');
    expect(corpoDoEnvio(fetchSimulado, 3).endereco).toEqual({
      cep: '01310100',
      logradouro: 'Rua Corrigida',
      numero: '8',
      complemento: null,
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
    });
  });
});
