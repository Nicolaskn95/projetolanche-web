import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ErroApi } from '@/servicos/api/erro-api';
import { ProvedorSessao, useSessao } from '@/sessao/provedor-sessao';
import { guardarSessaoRecemCriada } from '@/sessao/sessao-recem-criada';

import { configurarBaseApi, simularRespostasApi } from '../apoio/api';
import { respostaErro, sessaoLojista } from '../apoio/autenticacao';

const sessaoRenovada = { ...sessaoLojista, tokenAcesso: 'token-renovado' };

/** Tela de teste: mostra a situação da sessão e faz uma chamada autenticada. */
function TelaDeTeste({ chamada }: { readonly chamada: (token: string) => Promise<string> }) {
  const { estado, chamarAutenticado } = useSessao();
  return (
    <>
      <p>situação: {estado.situacao}</p>
      {estado.situacao === 'ativa' && <p>usuário: {estado.sessao.usuario.nome}</p>}
      <button
        type="button"
        onClick={() => void chamarAutenticado(chamada).then(console.info, console.info)}
      >
        chamar
      </button>
    </>
  );
}

function renderizar(chamada: (token: string) => Promise<string> = async () => 'ok') {
  return render(
    <ProvedorSessao>
      <TelaDeTeste chamada={chamada} />
    </ProvedorSessao>,
  );
}

describe('ProvedorSessao', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('começa verificando e fica ativa com a sessão renovada pelo cookie', async () => {
    simularRespostasApi([200, sessaoLojista]);

    renderizar();

    expect(screen.getByText('situação: verificando')).toBeInTheDocument();
    expect(await screen.findByText('usuário: Zé')).toBeInTheDocument();
    expect(screen.getByText('situação: ativa')).toBeInTheDocument();
  });

  it('usa a sessão recém-criada pelo login ou cadastro, sem renovar pelo cookie', async () => {
    const fetchSimulado = simularRespostasApi();
    guardarSessaoRecemCriada(sessaoLojista);

    renderizar();

    expect(await screen.findByText('usuário: Zé')).toBeInTheDocument();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('com NAO_AUTENTICADO renova uma vez e repete a chamada com o token novo', async () => {
    const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, sessaoRenovada]);
    const chamada = vi
      .fn<(token: string) => Promise<string>>()
      .mockRejectedValueOnce(new ErroApi(401, respostaErro('NAO_AUTENTICADO')))
      .mockResolvedValueOnce('ok');
    const registro = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    renderizar(chamada);
    await screen.findByText('situação: ativa');

    await userEvent.click(screen.getByRole('button', { name: 'chamar' }));

    await vi.waitFor(() => expect(registro).toHaveBeenCalledWith('ok'));
    expect(chamada.mock.calls).toEqual([['token-acesso-lojista'], ['token-renovado']]);
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('encerra a sessão quando a renovação responde SESSAO_INVALIDA', async () => {
    simularRespostasApi([200, sessaoLojista], [401, respostaErro('SESSAO_INVALIDA')]);
    const chamada = vi.fn(async () => Promise.reject(new ErroApi(401, respostaErro('NAO_AUTENTICADO'))));
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    renderizar(chamada);
    await screen.findByText('situação: ativa');

    await userEvent.click(screen.getByRole('button', { name: 'chamar' }));

    expect(await screen.findByText('situação: encerrada')).toBeInTheDocument();
    expect(chamada).toHaveBeenCalledOnce();
  });

  it('não guarda o token em localStorage, sessionStorage nem cookie', async () => {
    simularRespostasApi([200, sessaoLojista]);
    const gravarArmazenamento = vi.spyOn(Storage.prototype, 'setItem');

    renderizar();
    await screen.findByText('situação: ativa');

    expect(gravarArmazenamento).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).not.toContain(sessaoLojista.tokenAcesso);
    expect(document.cookie).toBe('');
  });

  it('useSessao fora do provedor diz o que falta', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<TelaDeTeste chamada={async () => 'ok'} />)).toThrow('ProvedorSessao');
  });
});
