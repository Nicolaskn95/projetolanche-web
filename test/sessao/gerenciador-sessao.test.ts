import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ErroApi } from '@/servicos/api/erro-api';
import {
  calcularAtrasoRenovacao,
  criarGerenciadorSessao,
  type EstadoSessao,
} from '@/sessao/gerenciador-sessao';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../apoio/api';
import { respostaErro, sessaoLojista } from '../apoio/autenticacao';

const sessaoRenovada = { ...sessaoLojista, tokenAcesso: 'token-renovado' };
const naoAutenticado = () => new ErroApi(401, respostaErro('NAO_AUTENTICADO'));

function criarComEstados() {
  const estados: EstadoSessao[] = [];
  const gerenciador = criarGerenciadorSessao((estado) => estados.push(estado));
  return { gerenciador, estados, ultimo: () => estados.at(-1) };
}

async function criarAtivo(...respostasDepois: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], ...respostasDepois);
  const criado = criarComEstados();
  await criado.gerenciador.iniciar();
  return { ...criado, fetchSimulado };
}

function caminhosChamados(fetchSimulado: ReturnType<typeof simularRespostasApi>) {
  return fetchSimulado.mock.calls.map((_, i) => new URL(chamadaFeita(fetchSimulado, i).url).pathname);
}

describe('calcularAtrasoRenovacao', () => {
  it.each([
    [900, 840_000],
    [200, 140_000],
    [60, 30_000],
  ])('com validade de %i s renova depois de %i ms', (validade, atraso) => {
    expect(calcularAtrasoRenovacao(validade)).toBe(atraso);
  });
});

describe('criarGerenciadorSessao', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ao iniciar renova pelo cookie e fica ativa com a sessão devolvida', async () => {
    const { ultimo, fetchSimulado } = await criarAtivo();

    expect(caminhosChamados(fetchSimulado)).toEqual(['/api/autenticacao/renovar']);
    expect(ultimo()).toEqual({ situacao: 'ativa', sessao: sessaoLojista });
  });

  it('ao iniciar com a sessão recém-criada fica ativa com ela, sem renovar', async () => {
    const fetchSimulado = simularRespostasApi();
    const { gerenciador, ultimo } = criarComEstados();

    await gerenciador.iniciar(sessaoLojista);

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(ultimo()).toEqual({ situacao: 'ativa', sessao: sessaoLojista });
  });

  it('ao iniciar com SESSAO_INVALIDA fica encerrada', async () => {
    simularRespostasApi([401, respostaErro('SESSAO_INVALIDA')]);
    const { gerenciador, ultimo } = criarComEstados();

    await gerenciador.iniciar();

    expect(ultimo()).toEqual({ situacao: 'encerrada' });
  });

  it('passa o token de acesso para a chamada e devolve o resultado dela', async () => {
    const { gerenciador } = await criarAtivo();
    const chamada = vi.fn(async (token: string) => `resultado com ${token}`);

    await expect(gerenciador.chamarAutenticado(chamada)).resolves.toBe(
      'resultado com token-acesso-lojista',
    );
    expect(chamada).toHaveBeenCalledOnce();
  });

  it('não repete a chamada quando o erro não é NAO_AUTENTICADO', async () => {
    const { gerenciador, fetchSimulado } = await criarAtivo();
    const negado = new ErroApi(403, respostaErro('ACESSO_NEGADO'));
    const chamada = vi.fn(async () => Promise.reject(negado));

    await expect(gerenciador.chamarAutenticado(chamada)).rejects.toBe(negado);
    expect(chamada).toHaveBeenCalledOnce();
    expect(fetchSimulado).toHaveBeenCalledOnce();
  });

  it('renova só uma vez: um segundo NAO_AUTENTICADO chega a quem chamou', async () => {
    const { gerenciador, fetchSimulado } = await criarAtivo([200, sessaoRenovada]);
    const chamada = vi.fn(async () => Promise.reject(naoAutenticado()));

    await expect(gerenciador.chamarAutenticado(chamada)).rejects.toMatchObject({
      codigo: 'NAO_AUTENTICADO',
    });
    expect(chamada).toHaveBeenCalledTimes(2);
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('chamadas simultâneas que recebem NAO_AUTENTICADO dividem uma única renovação', async () => {
    const { gerenciador, fetchSimulado } = await criarAtivo([200, sessaoRenovada]);
    const chamada = vi.fn(async (token: string) =>
      token === 'token-renovado' ? 'ok' : Promise.reject(naoAutenticado()),
    );

    const resultados = await Promise.all([
      gerenciador.chamarAutenticado(chamada),
      gerenciador.chamarAutenticado(chamada),
    ]);

    expect(resultados).toEqual(['ok', 'ok']);
    expect(caminhosChamados(fetchSimulado)).toEqual([
      '/api/autenticacao/renovar',
      '/api/autenticacao/renovar',
    ]);
  });

  it('recusa chamar sem sessão ativa', async () => {
    simularRespostasApi([401, respostaErro('SESSAO_INVALIDA')]);
    const { gerenciador } = criarComEstados();
    await gerenciador.iniciar();
    const chamada = vi.fn(async () => 'ok');

    await expect(gerenciador.chamarAutenticado(chamada)).rejects.toThrow('sessão ativa');
    expect(chamada).not.toHaveBeenCalled();
  });

  it('renova pouco antes de a validade acabar, e de novo depois da nova validade', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { fetchSimulado, ultimo } = await criarAtivo([200, sessaoRenovada], [200, sessaoLojista]);

    await vi.advanceTimersByTimeAsync(839_999);
    expect(fetchSimulado).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(1);
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(ultimo()).toEqual({ situacao: 'ativa', sessao: sessaoRenovada });

    await vi.advanceTimersByTimeAsync(840_000);
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('a renovação agendada que falha encerra a sessão', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { ultimo } = await criarAtivo([401, respostaErro('SESSAO_INVALIDA')]);

    await vi.advanceTimersByTimeAsync(840_000);

    expect(ultimo()).toEqual({ situacao: 'encerrada' });
  });

  it('ao sair chama a rota de saída, encerra e não renova mais', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { gerenciador, fetchSimulado, ultimo } = await criarAtivo([204]);

    await gerenciador.sair();
    await vi.advanceTimersByTimeAsync(900_000);

    expect(caminhosChamados(fetchSimulado)).toEqual([
      '/api/autenticacao/renovar',
      '/api/autenticacao/sair',
    ]);
    expect(ultimo()).toEqual({ situacao: 'encerrada' });
  });

  it('encerra a sessão local mesmo se a rota de saída falhar', async () => {
    const { gerenciador, ultimo } = await criarAtivo([500, respostaErro('ERRO_INTERNO')]);

    await expect(gerenciador.sair()).rejects.toMatchObject({ codigo: 'ERRO_INTERNO' });
    expect(ultimo()).toEqual({ situacao: 'encerrada' });
  });

  it('antes de iniciar não avisa mudança de estado', async () => {
    simularRespostasApi([204]);
    const { gerenciador, estados } = criarComEstados();

    await gerenciador.sair();

    expect(estados).toEqual([]);
  });

  it('depois de descartado não agenda renovação nem avisa mudança de estado', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const fetchSimulado = simularRespostasApi([200, sessaoLojista]);
    const { gerenciador, estados } = criarComEstados();

    const iniciando = gerenciador.iniciar();
    gerenciador.descartar();
    await iniciando;
    await vi.advanceTimersByTimeAsync(900_000);

    expect(estados).toEqual([]);
    expect(fetchSimulado).toHaveBeenCalledOnce();
  });

  it('descartar e iniciar de novo (montagem dupla do React) aproveita a mesma renovação', async () => {
    const fetchSimulado = simularRespostasApi([200, sessaoLojista]);
    const { gerenciador, ultimo } = criarComEstados();

    const primeira = gerenciador.iniciar();
    gerenciador.descartar();
    await Promise.all([primeira, gerenciador.iniciar()]);

    expect(fetchSimulado).toHaveBeenCalledOnce();
    expect(ultimo()).toEqual({ situacao: 'ativa', sessao: sessaoLojista });
  });
});
