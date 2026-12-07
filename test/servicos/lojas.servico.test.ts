import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  atualizarCorPrincipal,
  atualizarDadosLoja,
  atualizarFaixasAceite,
  atualizarHorariosLoja,
  atualizarPrazoAceite,
  atualizarRegrasPedido,
  consultarCepPainel,
  definirLojaPausada,
  enviarLogo,
  obterLoja,
  removerLogo,
} from '@/servicos/lojas.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { entradaDadosLoja, lojaPreenchida } from '../apoio/lojas';

const entradaHorarios = { horarios: lojaPreenchida.horarios };
const entradaCor = { corPrincipal: '#1E3A8A' };
const entradaPausa = { pausada: true };
const entradaRegras = {
  pedidoMinimo: 2000,
  tempoEstimadoEntregaMinutos: 45,
  tempoEstimadoRetiradaMinutos: null,
};
const entradaPrazo = { prazoAceiteMinutos: 20 };
const entradaFaixas = { faixasAceite: { percentualAmarelo: 10, percentualVermelho: 50 } };
const logo = new File(['webp'], 'logo.webp', { type: 'image/webp' });

const servicos = [
  {
    nome: 'obterLoja',
    chamar: () => obterLoja('token-acesso'),
    metodo: 'GET',
    caminho: '/api/painel/loja',
    corpoEnviado: undefined,
  },
  {
    nome: 'atualizarDadosLoja',
    chamar: () => atualizarDadosLoja('token-acesso', entradaDadosLoja),
    metodo: 'PUT',
    caminho: '/api/painel/loja/dados',
    corpoEnviado: entradaDadosLoja,
  },
  {
    nome: 'atualizarHorariosLoja',
    chamar: () => atualizarHorariosLoja('token-acesso', entradaHorarios),
    metodo: 'PUT',
    caminho: '/api/painel/loja/horarios',
    corpoEnviado: entradaHorarios,
  },
  {
    nome: 'atualizarCorPrincipal',
    chamar: () => atualizarCorPrincipal('token-acesso', entradaCor),
    metodo: 'PUT',
    caminho: '/api/painel/loja/cor-principal',
    corpoEnviado: entradaCor,
  },
  {
    nome: 'definirLojaPausada',
    chamar: () => definirLojaPausada('token-acesso', entradaPausa),
    metodo: 'PATCH',
    caminho: '/api/painel/loja/pausada',
    corpoEnviado: entradaPausa,
  },
  {
    nome: 'atualizarRegrasPedido',
    chamar: () => atualizarRegrasPedido('token-acesso', entradaRegras),
    metodo: 'PUT',
    caminho: '/api/painel/loja/regras-pedido',
    corpoEnviado: entradaRegras,
  },
  {
    nome: 'atualizarPrazoAceite',
    chamar: () => atualizarPrazoAceite('token-acesso', entradaPrazo),
    metodo: 'PUT',
    caminho: '/api/painel/loja/prazo-aceite',
    corpoEnviado: entradaPrazo,
  },
  {
    nome: 'atualizarFaixasAceite',
    chamar: () => atualizarFaixasAceite('token-acesso', entradaFaixas),
    metodo: 'PUT',
    caminho: '/api/painel/loja/faixas-aceite',
    corpoEnviado: entradaFaixas,
  },
] as const;

describe('serviços da loja', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)(
    '$nome chama $metodo $caminho com o token da sessão, o corpo e sem identificador de loja',
    async ({ chamar, metodo, caminho, corpoEnviado }) => {
      const fetchSimulado = simularRespostasApi([200, lojaPreenchida]);

      await chamar();

      const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe(metodo);
      expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
      expect(opcoes.body).toBe(corpoEnviado === undefined ? undefined : JSON.stringify(corpoEnviado));
      expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
    },
  );

  it.each(servicos)('$nome devolve a loja validada pelo esquema', async ({ chamar }) => {
    simularRespostasApi([200, { ...lojaPreenchida, campoExtra: 'ignorado' }]);

    await expect(chamar()).resolves.toEqual(lojaPreenchida);
  });

  it.each(servicos)('$nome recusa uma loja fora do contrato', async ({ chamar }) => {
    simularRespostasApi([200, { ...lojaPreenchida, horarios: { sexta: [] } }]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([401, respostaErro('NAO_AUTENTICADO', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'NAO_AUTENTICADO', mensagem: 'Mensagem da API.' });
  });
});

describe('serviços do logo', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('enviarLogo envia o arquivo no campo do contrato, com o token, e devolve a loja validada', async () => {
    const lojaComLogo = { ...lojaPreenchida, logoUrl: 'http://imagens.teste/loja/logo/a.webp' };
    const fetchSimulado = simularRespostasApi([200, lojaComLogo]);

    await expect(enviarLogo('token-acesso', logo)).resolves.toEqual(lojaComLogo);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/loja/logo`);
    expect(opcoes.method).toBe('PUT');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    const formulario = opcoes.body as FormData;
    expect([...formulario.keys()]).toEqual(['arquivo']);
    expect(formulario.get('arquivo')).toBeInstanceOf(File);
  });

  it.each([
    [413, 'IMAGEM_MUITO_GRANDE'],
    [415, 'FORMATO_IMAGEM_INVALIDO'],
  ] as const)('enviarLogo converte o erro %i em ErroApi %s', async (status, codigo) => {
    simularRespostasApi([status, respostaErro(codigo, 'Mensagem da API.')]);

    await expect(enviarLogo('token-acesso', logo)).rejects.toMatchObject({ codigo });
  });

  it('removerLogo chama DELETE no logo com o token e resolve com 204', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await expect(removerLogo('token-acesso')).resolves.toBeUndefined();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/loja/logo`);
    expect(opcoes.method).toBe('DELETE');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('removerLogo converte a resposta de erro em ErroApi', async () => {
    simularRespostasApi([403, respostaErro('ACESSO_NEGADO', 'Mensagem da API.')]);

    await expect(removerLogo('token-acesso')).rejects.toBeInstanceOf(ErroApi);
  });
});

describe('consultarCepPainel', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const encontrado = {
    situacao: 'encontrado',
    endereco: { cep: '01310100', logradouro: null, bairro: null, cidade: 'São Paulo', uf: 'SP' },
  };

  it('chama GET no CEP com o token, sem corpo e sem identificador de loja', async () => {
    const fetchSimulado = simularRespostasApi([200, encontrado]);

    await expect(consultarCepPainel('token-acesso', '01310100')).resolves.toEqual(encontrado);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/loja/cep/01310100`);
    expect(opcoes.method).toBe('GET');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(url).not.toContain('tenantId');
  });

  it.each([{ situacao: 'nao_encontrado' }, { situacao: 'indisponivel' }])('devolve %j', async (resposta) => {
    simularRespostasApi([200, resposta]);

    await expect(consultarCepPainel('token-acesso', '01310100')).resolves.toEqual(resposta);
  });

  it('recusa resposta fora do contrato', async () => {
    simularRespostasApi([200, { situacao: 'encontrado' }]);

    await expect(consultarCepPainel('token-acesso', '01310100')).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it('converte o erro da API em ErroApi', async () => {
    simularRespostasApi([401, respostaErro('NAO_AUTENTICADO', 'Mensagem da API.')]);

    await expect(consultarCepPainel('token-acesso', '01310100')).rejects.toBeInstanceOf(ErroApi);
  });
});
