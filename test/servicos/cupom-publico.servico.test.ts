import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { validarCupom } from '@/servicos/cupom-publico.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';

const entrada = { codigo: 'BEMVINDO', subtotal: 3500, whatsapp: '11987654321' };

describe('validarCupom (RF18)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia POST para a loja do slug com código, subtotal e WhatsApp, sem token nem identificador de loja', async () => {
    const fetchSimulado = simularRespostasApi([200, { codigo: 'BEMVINDO', desconto: 500 }]);

    await validarCupom('lanche-do-ze', entrada);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/cupons/validacao`);
    expect(opcoes.method).toBe('POST');
    expect(JSON.parse(String(opcoes.body))).toEqual(entrada);
    expect(cabecalhos.has('Authorization')).toBe(false);
    expect(String(opcoes.body)).not.toContain('tenantId');
  });

  it('devolve o cupom validado pelo contrato', async () => {
    simularRespostasApi([200, { codigo: 'BEMVINDO', desconto: 500 }]);

    await expect(validarCupom('lanche-do-ze', entrada)).resolves.toEqual({ codigo: 'BEMVINDO', desconto: 500 });
  });

  it('recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([200, { codigo: 'BEMVINDO', desconto: -1 }]);

    await expect(validarCupom('lanche-do-ze', entrada)).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each([
    [422, 'CUPOM_INVALIDO', 'Este cupom esgotou.'],
    [429, 'LIMITE_REQUISICOES', 'Muitas tentativas. Aguarde um instante.'],
  ] as const)('converte a recusa %s (%s) em ErroApi com a mensagem do servidor', async (status, codigo, mensagem) => {
    simularRespostasApi([status, respostaErro(codigo, mensagem)]);

    const erro = await validarCupom('lanche-do-ze', entrada).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo, mensagem });
  });
});
