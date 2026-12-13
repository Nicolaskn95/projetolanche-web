import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';

import { chamadaFeita, configurarBaseApi, type RespostaSimulada, type simularRespostasApi } from '../../../apoio/api';
import { lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';
import { mapaRenderizado, PONTO_SOLTO_NO_TESTE } from '../../../apoio/mapa-falso';
import { aba, abrirAba, abrirTelaLoja, barra, botaoSalvar, esperarSalvo } from '../../../apoio/tela-loja';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Tela Loja, Contato e endereço: mapa com pino e Ponto da loja (F83; RF11, p11, p12). */

const praca = { latitude: -23.5503, longitude: -46.6339 };
const regiao = { latitude: -23.56, longitude: -46.65 };
const lojaBairroComPonto: LojaPainel = { ...lojaPreenchida, pontoLoja: praca };
const lojaRaio: LojaPainel = { ...lojaPreenchida, modoEntrega: 'raio', pontoLoja: praca };
const RUA_NOVA = 'Rua Nova';
const MOTIVO = 'Confirme o pino no mapa para salvar o novo endereço.';

const abrirTela = (loja: LojaPainel, ...depois: RespostaSimulada[]) => abrirTelaLoja('Funcionamento e endereço', loja, ...depois);

const formulario = () => within(screen.getByRole('region', { name: 'Endereço' }));
const campo = (rotulo: string) => formulario().getByLabelText(rotulo);
const botaoLocalizar = () => formulario().getByRole('button', { name: 'Localizar no mapa' });
const caixaConfirmar = () => formulario().getByRole('checkbox', { name: 'Confirmo que o pino está na loja' });
const pinoNaTela = () => screen.queryByTestId('pino')?.textContent;
const mudarRua = async () => {
  await userEvent.clear(campo('Rua'));
  await userEvent.type(campo('Rua'), RUA_NOVA);
};

function corpoDe(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  return JSON.parse(String(chamadaFeita(fetchSimulado, indice).opcoes.body)) as Record<string, unknown>;
}

describe('Mapa do endereço da loja: quando aparece', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('loja sem endereço salvo nem preenchido não mostra o mapa', async () => {
    await abrirTela(lojaRecemCriada);

    expect(screen.queryByRole('group', { name: 'Mapa do endereço da loja' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Localizar no mapa' })).toBeNull();
  });

  it('com o endereço salvo o mapa abre no ponto da loja, com a confirmação marcada', async () => {
    await abrirTela(lojaBairroComPonto);

    expect(screen.getByRole('group', { name: 'Mapa do endereço da loja' })).toBeVisible();
    expect(pinoNaTela()).toBe(`${praca.latitude},${praca.longitude}`);
    expect(mapaRenderizado.atual).toMatchObject({ centro: praca, rotuloPino: 'Pino da loja' });
    expect(mapaRenderizado.atual?.pino).toEqual({ coordenadas: praca, arrastavel: true });
    expect(caixaConfirmar()).toBeChecked();
  });

  it('endereço salvo sem ponto abre o mapa sem pino, e a confirmação fica desabilitada', async () => {
    await abrirTela(lojaPreenchida);

    expect(pinoNaTela()).toBeUndefined();
    expect(caixaConfirmar()).toBeDisabled();
    expect(caixaConfirmar()).not.toBeChecked();
  });

  it('o mapa aparece quando o endereço da loja nova fica completo', async () => {
    await abrirTela(lojaRecemCriada);

    await userEvent.type(campo('CEP'), '01310100');
    await userEvent.type(campo('Número'), '1000');
    await userEvent.type(campo('Rua'), 'Avenida Paulista');
    await userEvent.type(campo('Bairro'), 'Bela Vista');
    await userEvent.type(campo('Cidade'), 'São Paulo');
    expect(screen.queryByRole('group', { name: 'Mapa do endereço da loja' })).toBeNull();
    await userEvent.type(campo('UF'), 'SP');

    expect(screen.getByRole('group', { name: 'Mapa do endereço da loja' })).toBeVisible();
  });

  it('"Localizar no mapa" fica desabilitado com o endereço da tela incompleto', async () => {
    await abrirTela(lojaPreenchida);

    await userEvent.clear(campo('Rua'));

    expect(botaoLocalizar()).toBeDisabled();
  });
});

describe('Mapa do endereço da loja: localizar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('endereço encontrado abre o pino nele, sem aviso, e pede nova confirmação', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, { situacao: 'encontrado', coordenadas: regiao }]);

    await userEvent.click(botaoLocalizar());

    await waitFor(() => expect(pinoNaTela()).toBe(`${regiao.latitude},${regiao.longitude}`));
    expect(mapaRenderizado.atual?.centro).toEqual(regiao);
    expect(screen.queryByText(/Não achamos|Não conseguimos/)).toBeNull();
    expect(caixaConfirmar()).not.toBeChecked();
    expect(botaoLocalizar()).toBeEnabled();
    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/entrega/localizacao');
    expect(opcoes.method).toBe('POST');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso-lojista');
    expect(corpoDe(fetchSimulado, 2)).toEqual({
      endereco: {
        cep: '01310100',
        logradouro: 'Avenida Paulista',
        numero: '1000',
        complemento: 'Loja 2',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        uf: 'SP',
      },
    });
  });

  it('endereço aproximado abre na região com o aviso para arrastar o pino', async () => {
    await abrirTela(lojaPreenchida, [200, { situacao: 'aproximado', coordenadas: regiao }]);

    await userEvent.click(botaoLocalizar());

    expect(await screen.findByText('Não achamos o endereço exato. Arraste o pino até a porta da loja.')).toBeVisible();
    expect(pinoNaTela()).toBe(`${regiao.latitude},${regiao.longitude}`);
  });

  it('não encontrado abre no ponto atual da loja, com o aviso', async () => {
    await abrirTela(lojaBairroComPonto, [200, { situacao: 'nao_encontrado' }]);

    await userEvent.click(botaoLocalizar());

    expect(await screen.findByText('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.')).toBeVisible();
    expect(pinoNaTela()).toBe(`${praca.latitude},${praca.longitude}`);
  });

  it('não encontrado e sem ponto abre na visão do Brasil, sem pino, com o aviso', async () => {
    await abrirTela(lojaPreenchida, [200, { situacao: 'nao_encontrado' }]);

    await userEvent.click(botaoLocalizar());

    expect(await screen.findByText('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.')).toBeVisible();
    expect(pinoNaTela()).toBeUndefined();
    expect(mapaRenderizado.atual?.zoom).toBe(4);
  });

  it('falha da consulta cai no mesmo aviso do não encontrado, sem erro na tela', async () => {
    await abrirTela(lojaPreenchida, [500, { codigo: 'ERRO_INTERNO', mensagem: 'Mensagem da API.', detalhes: [] }]);

    await userEvent.click(botaoLocalizar());

    expect(await screen.findByText('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.')).toBeVisible();
    expect(screen.queryByText('Mensagem da API.')).toBeNull();
  });

  it('mostra "Localizando…" enquanto a consulta não volta', async () => {
    await abrirTela(lojaPreenchida);
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));

    await userEvent.click(botaoLocalizar());

    expect(formulario().getByRole('button', { name: 'Localizando…' })).toBeDisabled();
  });
});

describe('Mapa do endereço da loja: localizar sozinho ao mudar o endereço', () => {
  beforeEach(() => {
    configurarBaseApi();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const esperar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('com o endereço completo mudado, localiza uma vez depois de um instante, sem repetir a mesma consulta', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, { situacao: 'encontrado', coordenadas: regiao }]);

    await mudarRua();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    await esperar(800);

    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(pinoNaTela()).toBe(`${regiao.latitude},${regiao.longitude}`);
    await userEvent.clear(campo('Complemento'));
    await esperar(2000);
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('só vale a última consulta: a resposta atrasada da anterior é descartada', async () => {
    await abrirTela(lojaBairroComPonto);
    const pendentes: Array<(resposta: Response) => void> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((resolver) => pendentes.push(resolver))),
    );
    const encontrado = (coordenadas: typeof praca) =>
      Response.json({ situacao: 'encontrado', coordenadas }, { status: 200 });

    await userEvent.click(botaoLocalizar());
    await mudarRua();
    await esperar(800);
    expect(pendentes).toHaveLength(2);
    await act(async () => {
      pendentes[1](encontrado(regiao));
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      pendentes[0](encontrado(PONTO_SOLTO_NO_TESTE));
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(pinoNaTela()).toBe(`${regiao.latitude},${regiao.longitude}`);
  });

  it('abrir a tela com o endereço salvo não localiza', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto);

    await esperar(2000);

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('endereço incompleto não localiza', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto);

    await userEvent.clear(campo('Rua'));
    await esperar(2000);

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('voltar ao endereço já consultado antes de o instante passar não consulta', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto);

    await userEvent.type(campo('Rua'), 'X');
    await userEvent.type(campo('Rua'), '{Backspace}');
    await esperar(2000);

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});

describe('Mapa do endereço da loja: o que vai no Salvar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('o pino solto no mapa e confirmado vai como pontoLoja', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, { ...lojaBairroComPonto, pontoLoja: PONTO_SOLTO_NO_TESTE }]);

    await userEvent.click(formulario().getByRole('button', { name: 'Soltar o pino' }));
    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 2).pontoLoja).toEqual(PONTO_SOLTO_NO_TESTE);
  });

  it('sem endereço achado e sem pino, tocar no mapa põe o pino, que confirmado vai no Salvar (p11)', async () => {
    const fetchSimulado = await abrirTela(
      lojaPreenchida,
      [200, { situacao: 'nao_encontrado' }],
      [200, { ...lojaPreenchida, pontoLoja: PONTO_SOLTO_NO_TESTE }],
    );
    await userEvent.click(botaoLocalizar());
    await screen.findByText('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.');

    await userEvent.click(formulario().getByRole('button', { name: 'Tocar no mapa' }));

    expect(pinoNaTela()).toBe(`${PONTO_SOLTO_NO_TESTE.latitude},${PONTO_SOLTO_NO_TESTE.longitude}`);
    expect(screen.queryByText(/Não conseguimos localizar/)).toBeNull();
    await userEvent.click(caixaConfirmar());
    await userEvent.click(botaoSalvar());
    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 3).pontoLoja).toEqual(PONTO_SOLTO_NO_TESTE);
  });

  it('soltar o pino tira o aviso do mapa', async () => {
    await abrirTela(lojaBairroComPonto, [200, { situacao: 'nao_encontrado' }]);
    await userEvent.click(botaoLocalizar());
    await screen.findByText('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.');

    await userEvent.click(formulario().getByRole('button', { name: 'Soltar o pino' }));

    expect(screen.queryByText('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.')).toBeNull();
  });

  it('pino movido e não conferido não é alteração: nada a salvar, e ele não vai com as outras mudanças', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, { situacao: 'encontrado', coordenadas: regiao }], [200, lojaBairroComPonto]);
    await userEvent.click(botaoLocalizar());
    await waitFor(() => expect(caixaConfirmar()).not.toBeChecked());
    expect(barra()).toBeNull();

    await userEvent.type(campo('Complemento'), '!');
    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 3)).not.toHaveProperty('pontoLoja');
  });

  it('marcar a confirmação depois de localizar manda o pino achado', async () => {
    const fetchSimulado = await abrirTela(
      lojaPreenchida,
      [200, { situacao: 'encontrado', coordenadas: regiao }],
      [200, { ...lojaPreenchida, pontoLoja: regiao }],
    );
    await userEvent.click(botaoLocalizar());
    await waitFor(() => expect(caixaConfirmar()).toBeEnabled());

    await userEvent.click(caixaConfirmar());
    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 3).pontoLoja).toEqual(regiao);
  });

  it('depois de salvar, o pino e a confirmação passam a ser os da loja devolvida', async () => {
    await abrirTela(lojaPreenchida, [200, { situacao: 'encontrado', coordenadas: regiao }], [200, { ...lojaPreenchida, pontoLoja: regiao }]);
    await userEvent.click(botaoLocalizar());
    await waitFor(() => expect(caixaConfirmar()).toBeEnabled());
    await userEvent.click(caixaConfirmar());

    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(caixaConfirmar()).toBeChecked();
    expect(pinoNaTela()).toBe(`${regiao.latitude},${regiao.longitude}`);
    expect(screen.queryByText(/valem o endereço e o pino anteriores/)).toBeNull();
  });
});

describe('Mapa do endereço da loja: modo raio', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('endereço mudado sem conferir o pino não é enviado: o motivo aparece no mapa, até o pino ser confirmado', async () => {
    const fetchSimulado = await abrirTela(lojaRaio, [200, { ...lojaRaio, pontoLoja: praca }]);

    await mudarRua();
    await userEvent.click(botaoSalvar());

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(formulario().getByRole('alert')).toHaveTextContent(MOTIVO);
    expect(caixaConfirmar()).toHaveAccessibleDescription(MOTIVO);
    expect(caixaConfirmar()).toHaveFocus();
    await userEvent.click(caixaConfirmar());
    expect(screen.queryByText(MOTIVO)).toBeNull();
    await userEvent.click(botaoSalvar());
    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 2)).toMatchObject({ pontoLoja: praca, endereco: { logradouro: RUA_NOVA } });
  });

  it('o erro do pino leva para a aba do endereço', async () => {
    await abrirTela(lojaRaio);
    await mudarRua();
    await abrirAba('Pedidos');

    await userEvent.click(botaoSalvar());

    expect(aba('Funcionamento e endereço')).toHaveAttribute('aria-selected', 'true');
    expect(caixaConfirmar()).toHaveFocus();
  });

  it('mudar só o telefone não pede o pino', async () => {
    const fetchSimulado = await abrirTela(lojaRaio, [200, lojaRaio]);
    await abrirAba('Dados da loja');
    await userEvent.type(screen.getByLabelText('Telefone'), '{Backspace}0');

    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 2)).toMatchObject({ telefone: '11987654320', pontoLoja: praca });
  });

  it('até salvar, a tela diz que valem o endereço e o pino anteriores', async () => {
    await abrirTela(lojaRaio);
    expect(screen.queryByText('Até você salvar, valem o endereço e o pino anteriores.')).toBeNull();

    await mudarRua();

    expect(screen.getByText('Até você salvar, valem o endereço e o pino anteriores.')).toBeVisible();
  });

  it('PONTO_LOJA_OBRIGATORIO mostra a mensagem junto do mapa e põe o foco na confirmação', async () => {
    await abrirTela(lojaBairroComPonto, [
      422,
      {
        codigo: 'PONTO_LOJA_OBRIGATORIO',
        mensagem: 'Confirme o pino da loja no mapa.',
        detalhes: [{ campo: 'pontoLoja', mensagem: 'Confirme o pino da loja no mapa.' }],
      },
    ]);

    await userEvent.type(campo('Complemento'), '!');
    await userEvent.click(botaoSalvar());

    const alerta = await formulario().findByText('Confirme o pino da loja no mapa.', { selector: '#mapa-loja-erro' });
    expect(alerta).toHaveAttribute('role', 'alert');
    expect(caixaConfirmar()).toHaveFocus();
    expect(caixaConfirmar()).toBeInvalid();
    expect(caixaConfirmar()).toHaveAccessibleDescription('Confirme o pino da loja no mapa.');
  });
});

describe('Mapa do endereço da loja: modo bairro', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('endereço mudado sem confirmar salva sem ponto e avisa que o ponto será apagado', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, { ...lojaBairroComPonto, pontoLoja: null }]);

    await mudarRua();
    expect(screen.getByText('O ponto da loja no mapa será apagado; confirme o pino para a entrega por raio.')).toBeVisible();
    expect(botaoSalvar()).toBeEnabled();
    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 2)).not.toHaveProperty('pontoLoja');
  });

  it('confirmando o pino o aviso some e o ponto vai', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, lojaBairroComPonto]);
    await mudarRua();

    await userEvent.click(caixaConfirmar());

    expect(screen.queryByText(/será apagado/)).toBeNull();
    await userEvent.click(botaoSalvar());
    await esperarSalvo();
    expect(corpoDe(fetchSimulado, 2).pontoLoja).toEqual(praca);
  });

  it('depois de salvar sem ponto, o mapa fica sem pino', async () => {
    await abrirTela(lojaBairroComPonto, [200, { ...lojaBairroComPonto, pontoLoja: null }]);
    await mudarRua();

    await userEvent.click(botaoSalvar());

    await esperarSalvo();
    expect(pinoNaTela()).toBeUndefined();
    expect(caixaConfirmar()).not.toBeChecked();
  });
});

describe('Mapa do endereço da loja: descartar', () => {
  beforeEach(() => {
    configurarBaseApi();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const esperar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const descartar = () => userEvent.click(screen.getByRole('button', { name: 'Descartar' }));

  it('volta ao pino e à confirmação salvos, e não localiza o endereço salvo de novo', async () => {
    const fetchSimulado = await abrirTela(lojaBairroComPonto, [200, { situacao: 'encontrado', coordenadas: regiao }]);
    await mudarRua();
    await esperar(800);
    expect(pinoNaTela()).toBe(`${regiao.latitude},${regiao.longitude}`);

    await descartar();
    await esperar(2000);

    expect(campo('Rua')).toHaveValue('Avenida Paulista');
    expect(pinoNaTela()).toBe(`${praca.latitude},${praca.longitude}`);
    expect(caixaConfirmar()).toBeChecked();
    expect(barra()).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('a localização que chega depois de descartar não mexe no pino', async () => {
    await abrirTela(lojaPreenchida);
    let responder: (resposta: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolver) => { responder = resolver; })));
    await mudarRua();
    await esperar(800);
    expect(formulario().getByRole('button', { name: 'Localizando…' })).toBeVisible();

    await descartar();
    expect(botaoLocalizar()).toBeEnabled();
    await act(async () => responder(Response.json({ situacao: 'encontrado', coordenadas: regiao }, { status: 200 })));

    expect(pinoNaTela()).toBeUndefined();
    expect(caixaConfirmar()).not.toBeChecked();
  });
});
