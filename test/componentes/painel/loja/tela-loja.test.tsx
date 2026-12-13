import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { entradaDadosLoja, lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';
import { abrirAba, abrirTelaLoja, barra, esperarSalvo, salvarAlteracoes } from '../../../apoio/tela-loja';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

const abrirTela = (loja: LojaPainel, ...depois: RespostaSimulada[]) => abrirTelaLoja('Endereço', loja, ...depois);
const abrirHorarios = (loja: LojaPainel, ...depois: RespostaSimulada[]) => abrirTelaLoja('Funcionamento', loja, ...depois);

function corpoEnviado(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  return JSON.parse(String(chamadaFeita(fetchSimulado, indice).opcoes.body)) as unknown;
}

const formularioDados = () => screen.getByRole('region', { name: 'Endereço' });
const formularioHorarios = () => screen.getByRole('region', { name: 'Horário de funcionamento' });
const dia = (nome: string) => within(formularioHorarios()).getByRole('group', { name: nome });
const faixa = (nomeDia: string, numero: number) =>
  within(dia(nomeDia)).getByRole('group', { name: `${nomeDia}, faixa ${numero}` });

async function digitarHora(campo: HTMLElement, hora: string) {
  await userEvent.clear(campo);
  await userEvent.type(campo, hora);
}

async function preencherDados() {
  await abrirAba('Dados da loja');
  await userEvent.clear(screen.getByLabelText('Nome da loja'));
  await userEvent.type(screen.getByLabelText('Nome da loja'), '  Lanche do Zé ');
  await userEvent.type(screen.getByLabelText('Telefone'), '(11) 98765-4321');
  await abrirAba('Endereço');
  const dados = within(formularioDados());
  await userEvent.type(dados.getByLabelText('CEP'), '01310-100');
  await userEvent.type(dados.getByLabelText('Rua'), 'Avenida Paulista');
  await userEvent.type(dados.getByLabelText('Número'), '1000');
  await userEvent.type(dados.getByLabelText('Bairro'), 'Bela Vista');
  await userEvent.type(dados.getByLabelText('Cidade'), 'São Paulo');
  await userEvent.type(dados.getByLabelText('UF'), 'sp');
}

describe('TelaLoja: abertura', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('busca a loja com o token da sessão e mostra os dados formatados para leitura', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    const { url, cabecalhos } = chamadaFeita(fetchSimulado, 1);
    expect(new URL(url).pathname).toBe('/api/painel/loja');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso-lojista');
    const dados = within(formularioDados());
    expect(dados.getByLabelText('CEP')).toHaveValue('01310-100');
    expect(dados.getByLabelText('Complemento')).toHaveValue('Loja 2');
    expect(dados.getByLabelText('UF')).toHaveValue('SP');
    await abrirAba('Dados da loja');
    expect(screen.getByLabelText('Nome da loja')).toHaveValue('Lanche do Zé');
    expect(screen.getByLabelText('Telefone')).toHaveValue('(11) 98765-4321');
  });

  it('mostra os sete dias, com o dia sem faixa como fechado, e não diz se a loja está aberta agora', async () => {
    await abrirHorarios(lojaPreenchida);

    const dias = within(formularioHorarios()).getAllByRole('group', { name: /^\p{L}+$/u });
    expect(dias).toHaveLength(7);
    for (const nome of ['Domingo', 'Segunda', 'Quarta', 'Quinta', 'Sábado']) {
      expect(dia(nome)).toHaveTextContent('Fechado');
    }
    expect(dia('Terça')).not.toHaveTextContent('Fechado');
    expect(within(faixa('Sexta', 1)).getByLabelText('Abre')).toHaveValue('11:00');
    expect(within(faixa('Sexta', 2)).getByLabelText('Fecha')).toHaveValue('02:00');
    expect(screen.queryByText(/aberta agora|fechada agora/i)).toBeNull();
  });

  it('a loja recém-criada aparece com os campos em branco e a semana fechada', async () => {
    await abrirTela(lojaRecemCriada);

    expect(within(formularioDados()).getByLabelText('CEP')).toHaveValue('');
    await abrirAba('Funcionamento');
    expect(within(formularioHorarios()).getAllByText('Fechado')).toHaveLength(7);
  });

  it('quando a busca falha mostra a mensagem e deixa tentar de novo', async () => {
    simularRespostasApi(
      [200, sessaoLojista],
      [500, respostaErro('ERRO_INTERNO', 'Mensagem da API.')],
      [200, lojaPreenchida],
    );
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaLoja />
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Mensagem da API.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('region', { name: 'Contato' })).toBeVisible();
  });

  it('mostra que está carregando enquanto a loja não chega', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify(sessaoLojista), { status: 200 }))
        .mockReturnValueOnce(new Promise<Response>(() => undefined)),
    );
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaLoja />
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Carregando os dados da loja…')).toBeVisible();
  });
});

describe('TelaLoja: contato e endereço', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia telefone e CEP só com dígitos, UF em maiúsculas e complemento vazio como nulo', async () => {
    const fetchSimulado = await abrirTela(lojaRecemCriada, [200, { situacao: 'indisponivel' }], [200, { ...lojaRecemCriada, ...entradaDadosLoja }]);

    await preencherDados();
    await salvarAlteracoes();

    await esperarSalvo();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 3);
    expect(new URL(url).pathname).toBe('/api/painel/loja/dados');
    expect(opcoes.method).toBe('PUT');
    expect(corpoEnviado(fetchSimulado, 3)).toEqual(entradaDadosLoja);
    expect(barra()).toBeNull();
  });

  it('envia o complemento quando preenchido', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await userEvent.type(within(formularioDados()).getByLabelText('Complemento'), '0');
    await salvarAlteracoes();

    await esperarSalvo();
    expect(corpoEnviado(fetchSimulado, 2)).toMatchObject({ endereco: { complemento: 'Loja 20' } });
  });

  it('com telefone incompleto não envia, mostra o erro e põe o foco nele', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);
    await abrirAba('Dados da loja');
    const telefone = screen.getByLabelText('Telefone');

    await userEvent.clear(telefone);
    await userEvent.type(telefone, '1198');
    await salvarAlteracoes();

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(telefone).toHaveAccessibleDescription(
      expect.stringContaining('Telefone inválido. Informe DDD e número, apenas dígitos.'),
    );
    expect(telefone).toHaveFocus();
    expect(screen.queryByText('Alterações salvas.')).toBeNull();
  });

  it('com VALIDACAO da API mostra a mensagem no topo e cada detalhe no seu campo', async () => {
    await abrirTela(lojaPreenchida, [
      400,
      {
        codigo: 'VALIDACAO',
        mensagem: 'Confira os campos informados.',
        detalhes: [{ campo: 'endereco.cep', mensagem: 'CEP não encontrado.' }],
      },
    ]);

    await userEvent.type(within(formularioDados()).getByLabelText('Complemento'), '0');
    await salvarAlteracoes();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confira os campos informados.',
    );
    const cep = within(formularioDados()).getByLabelText('CEP');
    expect(cep).toHaveAccessibleDescription('CEP não encontrado.');
    expect(cep).toHaveFocus();
  });
});

describe('TelaLoja: horário de funcionamento', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('aceita faixa que atravessa a meia-noite, avisa que fecha no dia seguinte e salva a semana', async () => {
    const salva = { ...lojaRecemCriada, horarios: { ...lojaRecemCriada.horarios, sabado: [{ abertura: '18:00', fechamento: '02:00' }] } };
    const fetchSimulado = await abrirHorarios(lojaRecemCriada, [200, salva]);

    await userEvent.click(within(dia('Sábado')).getByRole('button', { name: 'Adicionar faixa no sábado' }));
    const nova = within(faixa('Sábado', 1));
    expect(nova.getByLabelText('Abre')).toHaveFocus();
    await digitarHora(nova.getByLabelText('Abre'), '18:00');
    await digitarHora(nova.getByLabelText('Fecha'), '02:00');

    expect(nova.getByLabelText('Fecha')).toHaveAccessibleDescription('Fecha no dia seguinte (domingo).');
    expect(dia('Sábado')).not.toHaveTextContent('Fechado');
    await salvarAlteracoes();

    await esperarSalvo();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/horarios');
    expect(opcoes.method).toBe('PUT');
    expect(corpoEnviado(fetchSimulado, 2)).toEqual({ horarios: salva.horarios });
  });

  it('alterar uma faixa de um dia com várias mantém as outras', async () => {
    const fetchSimulado = await abrirHorarios(lojaPreenchida, [200, lojaPreenchida]);

    await digitarHora(within(faixa('Sexta', 2)).getByLabelText('Fecha'), '23:30');
    await salvarAlteracoes();

    await esperarSalvo();
    expect(corpoEnviado(fetchSimulado, 2)).toMatchObject({
      horarios: {
        sexta: [
          { abertura: '11:00', fechamento: '14:00' },
          { abertura: '18:00', fechamento: '23:30' },
        ],
      },
    });
  });

  it('corrigir a hora depois do erro tira o erro antigo', async () => {
    await abrirHorarios(lojaPreenchida);
    const fecha = within(faixa('Terça', 1)).getByLabelText('Fecha');
    await digitarHora(fecha, '18:00');
    await salvarAlteracoes();

    await digitarHora(fecha, '22:00');

    expect(fecha).not.toHaveAccessibleDescription();
  });

  it('faixa no mesmo dia não tem o aviso de dia seguinte', async () => {
    await abrirHorarios(lojaPreenchida);

    expect(within(faixa('Sexta', 1)).getByLabelText('Fecha')).not.toHaveAccessibleDescription();
    expect(within(faixa('Sexta', 2)).getByLabelText('Fecha')).toHaveAccessibleDescription(
      'Fecha no dia seguinte (sábado).',
    );
  });

  it('recusa no formulário abertura igual ao fechamento, sem enviar', async () => {
    const fetchSimulado = await abrirHorarios(lojaPreenchida);
    const fecha = within(faixa('Terça', 1)).getByLabelText('Fecha');

    await digitarHora(fecha, '18:00');
    await salvarAlteracoes();

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(fecha).toHaveAccessibleDescription(
      'A hora de fechamento deve ser diferente da hora de abertura.',
    );
    expect(fecha).toHaveFocus();
  });

  it('recusa no formulário faixa com hora em branco', async () => {
    const fetchSimulado = await abrirHorarios(lojaRecemCriada);

    await userEvent.click(within(dia('Segunda')).getByRole('button', { name: 'Adicionar faixa na segunda' }));
    await salvarAlteracoes();

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(within(faixa('Segunda', 1)).getByLabelText('Abre')).toHaveAccessibleDescription(
      'Hora inválida. Use o formato HH:mm.',
    );
  });

  it(`não deixa passar de 4 faixas por dia`, async () => {
    await abrirHorarios(lojaPreenchida);
    const adicionar = within(dia('Sexta')).getByRole('button', { name: 'Adicionar faixa na sexta' });

    await userEvent.click(adicionar);
    expect(adicionar).toBeEnabled();
    await userEvent.click(adicionar);

    expect(within(dia('Sexta')).getAllByRole('group')).toHaveLength(4);
    expect(adicionar).toBeDisabled();
    expect(dia('Sexta')).toHaveTextContent('Até 4 faixas por dia.');
  });

  it('remover a única faixa deixa o dia fechado e salva o dia vazio', async () => {
    const fetchSimulado = await abrirHorarios(lojaPreenchida, [200, lojaPreenchida]);

    await userEvent.click(within(faixa('Terça', 1)).getByRole('button', { name: 'Remover faixa 1 de terça' }));

    expect(dia('Terça')).toHaveTextContent('Fechado');
    expect(dia('Terça')).toHaveFocus();
    // O dia recebe o foco por código, mas não entra na ordem do Tab.
    expect(dia('Terça')).toHaveAttribute('tabindex', '-1');
    await salvarAlteracoes();
    await esperarSalvo();
    expect(corpoEnviado(fetchSimulado, 2)).toMatchObject({ horarios: { terca: [], sexta: lojaPreenchida.horarios.sexta } });
  });

  it('HORARIOS_SOBREPOSTOS mostra a mensagem no topo e o detalhe na faixa em conflito', async () => {
    await abrirHorarios(lojaPreenchida, [
      422,
      {
        codigo: 'HORARIOS_SOBREPOSTOS',
        mensagem: 'Há faixas de horário que se sobrepõem.',
        detalhes: [{ campo: 'horarios.sexta.1', mensagem: 'Sobrepõe a faixa de sábado.' }],
      },
    ]);

    await digitarHora(within(faixa('Sexta', 1)).getByLabelText('Abre'), '10:00');
    await salvarAlteracoes();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Há faixas de horário que se sobrepõem.',
    );
    expect(faixa('Sexta', 2)).toHaveAccessibleDescription('Sobrepõe a faixa de sábado.');
    expect(faixa('Sexta', 2)).toHaveFocus();
    expect(faixa('Sexta', 2)).toHaveAttribute('tabindex', '-1');
    expect(faixa('Sexta', 1)).not.toHaveAccessibleDescription();
  });

  it('VALIDACAO com detalhe de um campo da faixa mostra o erro nesse campo, e um do dia no dia', async () => {
    await abrirHorarios(lojaPreenchida, [
      400,
      {
        codigo: 'VALIDACAO',
        mensagem: 'Confira os campos informados.',
        detalhes: [
          { campo: 'horarios.sexta.0.fechamento', mensagem: 'Hora inválida. Use o formato HH:mm.' },
          { campo: 'horarios.terca', mensagem: 'Cada dia aceita no máximo 4 faixas de horário.' },
        ],
      },
    ]);

    await digitarHora(within(faixa('Sexta', 1)).getByLabelText('Abre'), '10:00');
    await salvarAlteracoes();

    const fecha = within(faixa('Sexta', 1)).getByLabelText('Fecha');
    await vi.waitFor(() => expect(fecha).toHaveAccessibleDescription('Hora inválida. Use o formato HH:mm.'));
    expect(within(faixa('Sexta', 1)).getByLabelText('Abre')).not.toHaveAccessibleDescription();
    expect(dia('Terça')).toHaveAccessibleDescription('Cada dia aceita no máximo 4 faixas de horário.');
    expect(dia('Terça')).toHaveFocus();
  });

  it('mexer nas faixas tira os erros antigos, que já não apontam para a faixa certa', async () => {
    await abrirHorarios(lojaPreenchida, [
      422,
      {
        codigo: 'HORARIOS_SOBREPOSTOS',
        mensagem: 'Há faixas de horário que se sobrepõem.',
        detalhes: [{ campo: 'horarios.sexta.1', mensagem: 'Sobrepõe a faixa de sábado.' }],
      },
    ]);
    await digitarHora(within(faixa('Sexta', 1)).getByLabelText('Abre'), '10:00');
    await salvarAlteracoes();
    await screen.findByRole('alert');

    await userEvent.click(within(faixa('Sexta', 1)).getByRole('button', { name: 'Remover faixa 1 de sexta' }));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(faixa('Sexta', 1)).not.toHaveAccessibleDescription();
  });
});
