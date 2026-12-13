import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';

import { configurarBaseApi, type RespostaSimulada } from '../../../apoio/api';
import { respostaErro } from '../../../apoio/autenticacao';
import { entradaDadosLoja, lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';
import { abrirAba, abrirTelaLoja, barra, envio, esperarSalvo, salvarAlteracoes, trocarTexto } from '../../../apoio/tela-loja';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/*
 * Etapa 2 em /painel/loja: pausa (RF24), regras de pedido (RF25) e o aviso de loja sem
 * endereço (dúvida E2-9).
 */

const abrirTela = (loja: LojaPainel, ...depois: RespostaSimulada[]) => abrirTelaLoja('Pedidos', loja, ...depois);

const AVISO_SEM_ENDERECO = /não recebe pedidos até o endereço ser preenchido/u;

const cartaoPausa = () => screen.getByRole('region', { name: /^Pedidos (liberados|pausados)/u });
const formularioRegras = () => screen.getByRole('region', { name: 'Regras de pedido' });
const campoRegra = (rotulo: string) => within(formularioRegras()).getByLabelText(rotulo);
const salvarRegras = salvarAlteracoes;

async function salvarDadosComEndereco() {
  await abrirAba('Dados da loja');
  await userEvent.type(screen.getByLabelText('Telefone'), '11987654321');
  await abrirAba('Funcionamento e endereço');
  await userEvent.type(screen.getByLabelText('CEP'), '01310100');
  await userEvent.type(screen.getByLabelText('Rua'), 'Avenida Paulista');
  await userEvent.type(screen.getByLabelText('Número'), '1000');
  await userEvent.type(screen.getByLabelText('Bairro'), 'Bela Vista');
  await userEvent.type(screen.getByLabelText('Cidade'), 'São Paulo');
  await userEvent.type(screen.getByLabelText('UF'), 'SP');
  await salvarAlteracoes();
}

describe('TelaLoja: loja sem endereço (E2-9)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('avisa que a loja não recebe pedidos e o aviso some depois de salvar os dados com endereço', async () => {
    await abrirTela(lojaRecemCriada, [200, { situacao: 'indisponivel' }], [200, { ...lojaRecemCriada, ...entradaDadosLoja }]);
    expect(screen.getByText(AVISO_SEM_ENDERECO)).toBeVisible();

    await salvarDadosComEndereco();

    await esperarSalvo();
    expect(screen.queryByText(AVISO_SEM_ENDERECO)).toBeNull();
  });

  it('a loja com endereço não tem o aviso', async () => {
    await abrirTela(lojaPreenchida);

    expect(screen.queryByText(AVISO_SEM_ENDERECO)).toBeNull();
  });

  it('o aviso continua quando o salvamento dos dados falha', async () => {
    await abrirTela(lojaRecemCriada, [200, { situacao: 'indisponivel' }], [500, respostaErro('ERRO_INTERNO', 'Mensagem da API.')]);

    await salvarDadosComEndereco();

    expect(await screen.findByRole('alert')).toHaveTextContent('Mensagem da API.');
    expect(screen.getByText(AVISO_SEM_ENDERECO)).toBeVisible();
  });
});

describe('TelaLoja: pausa de pedidos (RF24)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pausar envia pausada verdadeiro e mostra a loja pausada assim que a rota responde', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, pausada: true }]);
    expect(cartaoPausa()).toHaveAccessibleName('Pedidos liberados');
    expect(cartaoPausa()).not.toHaveTextContent('depois que o endereço for preenchido');
    expect(within(cartaoPausa()).getByRole('heading')).not.toHaveClass('text-alerta');

    await userEvent.click(within(cartaoPausa()).getByRole('button', { name: 'Pausar pedidos' }));

    expect(await screen.findByRole('region', { name: 'Pedidos pausados' })).toBeVisible();
    expect(within(cartaoPausa()).getByRole('heading')).toHaveClass('text-alerta');
    expect(within(cartaoPausa()).getByRole('status')).toHaveTextContent('Pedidos pausados.');
    expect(within(cartaoPausa()).getByRole('button', { name: 'Retomar pedidos' })).toBeEnabled();
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/pausada',
      metodo: 'PATCH',
      corpo: { pausada: true },
    });
  });

  it('retomar envia pausada falso e mostra a loja liberada', async () => {
    const pausada = { ...lojaPreenchida, pausada: true };
    const fetchSimulado = await abrirTela(pausada, [200, lojaPreenchida]);
    expect(cartaoPausa()).toHaveTextContent('O cardápio não aceita pedidos novos até você retomar.');

    await userEvent.click(within(cartaoPausa()).getByRole('button', { name: 'Retomar pedidos' }));

    expect(await screen.findByRole('region', { name: 'Pedidos liberados' })).toBeVisible();
    expect(within(cartaoPausa()).getByRole('status')).toHaveTextContent('Pedidos retomados.');
    expect(cartaoPausa()).toHaveTextContent('dentro do horário de funcionamento');
    expect(envio(fetchSimulado, 2).corpo).toEqual({ pausada: false });
  });

  it('o estado não muda antes da resposta, e o botão fica travado enquanto ela não chega', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);
    fetchSimulado.mockReturnValueOnce(new Promise<Response>(() => undefined));

    await userEvent.click(within(cartaoPausa()).getByRole('button', { name: 'Pausar pedidos' }));

    expect(cartaoPausa()).toHaveAccessibleName('Pedidos liberados');
    expect(within(cartaoPausa()).getByRole('button', { name: 'Pausando…' })).toBeDisabled();
  });

  it('quando a rota falha mostra a mensagem da API e mantém o estado', async () => {
    await abrirTela(lojaPreenchida, [500, respostaErro('ERRO_INTERNO', 'Mensagem da API.')]);

    await userEvent.click(within(cartaoPausa()).getByRole('button', { name: 'Pausar pedidos' }));

    expect(await within(cartaoPausa()).findByRole('alert')).toHaveTextContent('Mensagem da API.');
    expect(cartaoPausa()).toHaveAccessibleName('Pedidos liberados');
    expect(within(cartaoPausa()).getByRole('button', { name: 'Pausar pedidos' })).toBeEnabled();
  });

  it('na loja sem endereço, liberada diz que só recebe depois do endereço', async () => {
    await abrirTela(lojaRecemCriada);

    expect(cartaoPausa()).toHaveTextContent('depois que o endereço for preenchido');
  });
});

describe('TelaLoja: regras de pedido (RF25)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o mínimo em reais, só para entrega, e os tempos em minutos', async () => {
    await abrirTela(lojaPreenchida);

    expect(campoRegra('Pedido mínimo para entrega')).toHaveValue('R$ 20,00');
    expect(campoRegra('Pedido mínimo para entrega')).toHaveAccessibleDescription(
      expect.stringContaining('A retirada não tem mínimo.'),
    );
    expect(campoRegra('Tempo estimado de entrega')).toHaveValue('45');
    expect(campoRegra('Tempo estimado de retirada')).toHaveValue('20');
  });

  it('tempo vazio aparece como não informado', async () => {
    await abrirTela(lojaRecemCriada);

    expect(campoRegra('Pedido mínimo para entrega')).toHaveValue('R$ 0,00');
    for (const rotulo of ['Tempo estimado de entrega', 'Tempo estimado de retirada']) {
      expect(campoRegra(rotulo)).toHaveValue('');
      expect(campoRegra(rotulo)).toHaveAttribute('placeholder', 'Não informado');
    }
  });

  it('envia o mínimo digitado em reais como centavos e o tempo vazio como nulo', async () => {
    const salva = {
      ...lojaPreenchida,
      pedidoMinimo: 3050,
      tempoEstimadoEntregaMinutos: 140,
      tempoEstimadoRetiradaMinutos: null,
    };
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, salva]);

    await trocarTexto(campoRegra('Pedido mínimo para entrega'), '3050');
    await trocarTexto(campoRegra('Tempo estimado de entrega'), '1h40');
    await trocarTexto(campoRegra('Tempo estimado de retirada'), '');
    await salvarRegras();

    await esperarSalvo();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/regras-pedido',
      metodo: 'PUT',
      corpo: { pedidoMinimo: 3050, tempoEstimadoEntregaMinutos: 140, tempoEstimadoRetiradaMinutos: null },
    });
    expect(campoRegra('Pedido mínimo para entrega')).toHaveValue('R$ 30,50');
    expect(campoRegra('Tempo estimado de retirada')).toHaveAttribute('placeholder', 'Não informado');
  });

  it('mínimo vazio é enviado como zero, sem mínimo', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await trocarTexto(campoRegra('Pedido mínimo para entrega'), '');
    await salvarRegras();

    await esperarSalvo();
    expect(envio(fetchSimulado, 2).corpo).toMatchObject({ pedidoMinimo: 0 });
  });

  it.each([
    ['0', 'O tempo estimado deve ser de pelo menos 1 minuto.'],
    ['241', 'O tempo estimado deve ser de no máximo 240 minutos.'],
  ])('recusa no formulário o tempo %s, sem enviar, com o erro e o foco no campo', async (tempo, mensagem) => {
    const fetchSimulado = await abrirTela(lojaPreenchida);
    const campo = campoRegra('Tempo estimado de retirada');

    await trocarTexto(campo, tempo);
    await salvarRegras();

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(campo).toHaveAccessibleDescription(expect.stringContaining(mensagem));
    expect(campo).toHaveFocus();
  });

  it('aceita os limites de 1 e 240 minutos', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await trocarTexto(campoRegra('Tempo estimado de entrega'), '240');
    await trocarTexto(campoRegra('Tempo estimado de retirada'), '1');
    await salvarRegras();

    await esperarSalvo();
    expect(envio(fetchSimulado, 2).corpo).toMatchObject({
      tempoEstimadoEntregaMinutos: 240,
      tempoEstimadoRetiradaMinutos: 1,
    });
  });

  it('VALIDACAO da API mostra a mensagem na barra e cada detalhe no campo certo', async () => {
    await abrirTela(lojaPreenchida, [
      400,
      {
        codigo: 'VALIDACAO',
        mensagem: 'Confira os campos informados.',
        detalhes: [
          { campo: 'tempoEstimadoEntregaMinutos', mensagem: 'Tempo de entrega recusado.' },
          { campo: 'pedidoMinimo', mensagem: 'Mínimo recusado.' },
        ],
      },
    ]);

    await trocarTexto(campoRegra('Tempo estimado de entrega'), '50');
    await salvarRegras();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Regras de pedido: Confira os campos informados.',
    );
    expect(campoRegra('Pedido mínimo para entrega')).toHaveAccessibleDescription(
      expect.stringContaining('Mínimo recusado.'),
    );
    expect(campoRegra('Pedido mínimo para entrega')).toHaveFocus();
    expect(campoRegra('Tempo estimado de entrega')).toHaveAccessibleDescription(
      expect.stringContaining('Tempo de entrega recusado.'),
    );
    expect(campoRegra('Tempo estimado de retirada')).not.toHaveAccessibleDescription(
      expect.stringContaining('recusado'),
    );
  });

  it('mexer num campo depois de salvar tira o aviso de salvo e traz a barra de volta', async () => {
    const salva = { ...lojaPreenchida, tempoEstimadoEntregaMinutos: 50 };
    await abrirTela(lojaPreenchida, [200, salva]);
    await trocarTexto(campoRegra('Tempo estimado de entrega'), '50');
    await salvarRegras();
    await esperarSalvo();
    expect(barra()).toBeNull();

    await userEvent.type(campoRegra('Tempo estimado de retirada'), '5');

    expect(screen.queryByText('Alterações salvas.')).toBeNull();
    expect(barra()).toBeVisible();
  });
});

describe('TelaLoja: a pausa e o rascunho', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pausar não salva nem apaga o que está sendo editado', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, pausada: true, pedidoMinimo: 1 }]);
    await trocarTexto(campoRegra('Tempo estimado de entrega'), '50');

    await userEvent.click(within(cartaoPausa()).getByRole('button', { name: 'Pausar pedidos' }));
    await screen.findByRole('region', { name: 'Pedidos pausados' });

    expect(campoRegra('Tempo estimado de entrega')).toHaveValue('50');
    expect(campoRegra('Pedido mínimo para entrega')).toHaveValue('R$ 20,00');
    expect(barra()).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});
