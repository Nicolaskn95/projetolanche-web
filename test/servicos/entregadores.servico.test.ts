import { beforeEach, describe, expect, it } from 'vitest';

import {
  alterarAtivoEntregador,
  contarEntregasPorEntregador,
  criarEntregador,
  editarEntregador,
  listarEntregadores,
} from '@/servicos/entregadores.servico';
import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { contagemNoPeriodo, entregadorJoao } from '../apoio/entregas';

const servicos = [
  {
    nome: 'listarEntregadores',
    chamar: () => listarEntregadores('token-acesso'),
    resposta: { entregadores: [entregadorJoao] },
    foraDoContrato: { entregadores: [{ ...entregadorJoao, ativo: 'sim' }] },
    metodo: 'GET',
    caminho: '/api/painel/entregadores',
    corpo: undefined,
  },
  {
    nome: 'criarEntregador',
    chamar: () => criarEntregador('token-acesso', { nome: 'João Motoboy', whatsapp: '11987654321' }),
    resposta: entregadorJoao,
    foraDoContrato: { ...entregadorJoao, whatsapp: 'abc' },
    metodo: 'POST',
    caminho: '/api/painel/entregadores',
    corpo: { nome: 'João Motoboy', whatsapp: '11987654321' },
  },
  {
    nome: 'alterarAtivoEntregador',
    chamar: () => alterarAtivoEntregador('token-acesso', entregadorJoao.id, { ativo: false }),
    resposta: { ...entregadorJoao, ativo: false },
    foraDoContrato: { ...entregadorJoao, id: '' },
    metodo: 'PATCH',
    caminho: `/api/painel/entregadores/${entregadorJoao.id}/ativo`,
    corpo: { ativo: false },
  },
  {
    nome: 'editarEntregador',
    chamar: () => editarEntregador('token-acesso', entregadorJoao.id, { nome: 'João Silva', whatsapp: '11912345678' }),
    resposta: { ...entregadorJoao, nome: 'João Silva', whatsapp: '11912345678' },
    foraDoContrato: { ...entregadorJoao, whatsapp: 'abc' },
    metodo: 'PUT',
    caminho: `/api/painel/entregadores/${entregadorJoao.id}`,
    corpo: { nome: 'João Silva', whatsapp: '11912345678' },
  },
  {
    nome: 'contarEntregasPorEntregador',
    chamar: () => contarEntregasPorEntregador('token-acesso', { dataInicio: '2026-11-01', dataFim: '2026-11-24' }),
    resposta: contagemNoPeriodo,
    foraDoContrato: { ...contagemNoPeriodo, entregadores: [{ ...contagemNoPeriodo.entregadores[0], entregasConcluidas: -1 }] },
    metodo: 'GET',
    caminho: '/api/painel/entregadores/entregas?dataInicio=2026-11-01&dataFim=2026-11-24',
    corpo: undefined,
  },
] as const;

describe('serviços de entregadores', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome chama $metodo $caminho com o token e o corpo, sem identificador de loja', async (s) => {
    const fetchSimulado = simularRespostasApi([s.metodo === 'POST' ? 201 : 200, s.resposta]);

    await s.chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${s.caminho}`);
    expect(opcoes.method).toBe(s.metodo);
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(opcoes.body === undefined ? undefined : JSON.parse(String(opcoes.body))).toEqual(s.corpo);
    expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
  });

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async (s) => {
    simularRespostasApi([s.metodo === 'POST' ? 201 : 200, s.resposta]);

    await expect(s.chamar()).resolves.toEqual(s.resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async (s) => {
    simularRespostasApi([s.metodo === 'POST' ? 201 : 200, s.foraDoContrato]);

    await expect(s.chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async (s) => {
    simularRespostasApi([404, respostaErro('ENTREGADOR_NAO_ENCONTRADO', 'Entregador não encontrado.')]);

    const erro = await s.chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({
      codigo: 'ENTREGADOR_NAO_ENCONTRADO',
      mensagem: 'Entregador não encontrado.',
    });
  });
});
