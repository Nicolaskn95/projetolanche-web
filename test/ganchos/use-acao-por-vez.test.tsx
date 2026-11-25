import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import { ErroApi } from '@/servicos/api/erro-api';
import { ProvedorSessao, useSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../apoio/api';
import { sessaoLojista } from '../apoio/autenticacao';

function embrulho({ children }: { readonly children: ReactNode }) {
  return <ProvedorSessao>{children}</ProvedorSessao>;
}

async function montarComSessao(aoFalhar?: (erro: unknown) => void) {
  const gancho = renderHook(
    () => ({ acao: useAcaoPorVez(aoFalhar), sessao: useSessao() }),
    { wrapper: embrulho },
  );
  await waitFor(() => expect(gancho.result.current.sessao.estado.situacao).toBe('ativa'));
  return gancho;
}

describe('useAcaoPorVez', () => {
  beforeEach(() => {
    configurarBaseApi();
    simularRespostasApi([200, sessaoLojista]);
  });

  it('ignora chamada simultânea enquanto uma ação ainda está em andamento e libera após concluir', async () => {
    const aoFalhar = vi.fn();
    const { result } = await montarComSessao(aoFalhar);

    let resolver!: (valor: string) => void;
    const primeira = vi.fn(() => new Promise<string>((resolve) => (resolver = resolve)));
    const segunda = vi.fn(async () => 'segunda');

    let ret1!: Promise<boolean>;
    let ret2!: Promise<boolean>;
    await act(async () => {
      ret1 = result.current.acao.executar(primeira, (r) => r);
      ret2 = result.current.acao.executar(segunda, (r) => r);
    });

    expect(await ret2).toBe(false);
    expect(primeira).toHaveBeenCalledTimes(1);
    expect(segunda).not.toHaveBeenCalled();
    expect(result.current.acao.ocupado).toBe(true);

    await act(async () => {
      resolver('Concluído');
      expect(await ret1).toBe(true);
    });

    expect(result.current.acao.ocupado).toBe(false);
    expect(result.current.acao.aviso).toEqual({ anuncio: 'Concluído' });

    await act(async () => {
      const ret3 = await result.current.acao.executar(segunda, (r) => `Fez ${r}`);
      expect(ret3).toBe(true);
    });
    expect(segunda).toHaveBeenCalledTimes(1);
    expect(result.current.acao.aviso).toEqual({ anuncio: 'Fez segunda' });
    expect(aoFalhar).not.toHaveBeenCalled();
  });

  it('quando aoFalharLocal retorna true, limpa o aviso global e não chama aoFalhar', async () => {
    const aoFalhar = vi.fn();
    const { result } = await montarComSessao(aoFalhar);
    const erro = new ErroApi(422, { codigo: 'ENTREGADOR_INATIVO', mensagem: 'Desativado.', detalhes: [] });

    let retornou!: boolean;
    await act(async () => {
      retornou = await result.current.acao.executar(
        async () => {
          throw erro;
        },
        () => 'ok',
        () => true,
      );
    });

    expect(retornou).toBe(false);
    expect(result.current.acao.ocupado).toBe(false);
    expect(result.current.acao.aviso).toEqual({});
    expect(aoFalhar).not.toHaveBeenCalled();
  });

  it('quando aoFalharLocal retorna false, exibe o erro no aviso e chama aoFalhar', async () => {
    const aoFalhar = vi.fn();
    const { result } = await montarComSessao(aoFalhar);
    const erro = new ErroApi(422, { codigo: 'TRANSICAO_STATUS_INVALIDA', mensagem: 'Inválida.', detalhes: [] });

    let retornou!: boolean;
    await act(async () => {
      retornou = await result.current.acao.executar(
        async () => {
          throw erro;
        },
        () => 'ok',
        () => false,
      );
    });

    expect(retornou).toBe(false);
    expect(result.current.acao.ocupado).toBe(false);
    expect(result.current.acao.aviso).toEqual({ erro: 'Inválida.' });
    expect(aoFalhar).toHaveBeenCalledWith(erro);
  });
});
