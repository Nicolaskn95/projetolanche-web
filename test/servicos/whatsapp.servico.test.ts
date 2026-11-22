import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { iniciarConexaoWhatsapp, obterWhatsapp } from '@/servicos/whatsapp.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { CODIGO_QR, whatsappConectando, whatsappDesconectado } from '../apoio/whatsapp';

const servicos = [
  {
    nome: 'obterWhatsapp',
    chamar: () => obterWhatsapp('token-acesso'),
    resposta: whatsappDesconectado,
    foraDoContrato: { ...whatsappDesconectado, situacao: 'desligado' },
    metodo: 'GET',
    caminho: '/api/painel/whatsapp',
  },
  {
    nome: 'iniciarConexaoWhatsapp',
    chamar: () => iniciarConexaoWhatsapp('token-acesso'),
    resposta: { conexao: whatsappConectando, codigoQr: CODIGO_QR },
    foraDoContrato: { conexao: whatsappConectando, codigoQr: '' },
    metodo: 'POST',
    caminho: '/api/painel/whatsapp/conexao',
  },
] as const;

describe('serviços do WhatsApp', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)(
    '$nome chama $metodo $caminho com o token da sessão, sem corpo nem identificador de loja',
    async ({ chamar, resposta, metodo, caminho }) => {
      const fetchSimulado = simularRespostasApi([200, resposta]);

      await chamar();

      const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe(metodo);
      expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
      expect(opcoes.body).toBeUndefined();
    },
  );

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async ({ chamar, resposta }) => {
    simularRespostasApi([200, resposta]);

    await expect(chamar()).resolves.toEqual(resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async ({ chamar, foraDoContrato }) => {
    simularRespostasApi([200, foraDoContrato]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([503, respostaErro('WHATSAPP_INDISPONIVEL', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'WHATSAPP_INDISPONIVEL', mensagem: 'Mensagem da API.' });
  });
});
