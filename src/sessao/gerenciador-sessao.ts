import type { Sessao } from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { renovarSessao, sair as sairNaApi } from '@/servicos/autenticacao.servico';

/** Situação da sessão vista pelas telas do painel (seção 5.2 do ARQUITETURA.md). */
export type EstadoSessao =
  | { readonly situacao: 'verificando' }
  | { readonly situacao: 'ativa'; readonly sessao: Sessao }
  | { readonly situacao: 'encerrada' };

export const ESTADO_INICIAL_SESSAO: EstadoSessao = { situacao: 'verificando' };

/** Quanto antes do fim da validade do token de acesso a renovação acontece. */
const ANTECEDENCIA_RENOVACAO_SEGUNDOS = 60;

/**
 * Milissegundos até renovar: um minuto antes do fim da validade, mas nunca antes da metade
 * dela, para uma validade curta não virar renovação contínua.
 */
export function calcularAtrasoRenovacao(validadeSegundos: number): number {
  const segundos = Math.max(validadeSegundos - ANTECEDENCIA_RENOVACAO_SEGUNDOS, validadeSegundos / 2);
  return segundos * 1000;
}

export interface GerenciadorSessao {
  /**
   * Com a sessão recém-criada pelo login ou cadastro, fica ativa com ela. Sem ela, renova
   * pelo cookie (ao abrir ou recarregar o painel); falhou, a sessão fica encerrada.
   */
  iniciar(sessaoRecemCriada?: Sessao): Promise<void>;
  /**
   * Faz a chamada com o token de acesso. Com `NAO_AUTENTICADO`, renova uma vez e repete;
   * qualquer outro erro, ou o erro da repetição, chega a quem chamou.
   */
  chamarAutenticado<T>(chamada: (tokenAcesso: string) => Promise<T>): Promise<T>;
  /** Encerra a sessão na API e aqui, mesmo que a API falhe. */
  sair(): Promise<void>;
  /** Para a renovação agendada e deixa de avisar mudanças. `iniciar` religa. */
  descartar(): void;
}

/**
 * Guarda a sessão só em memória, nesta closure: o token de acesso nunca vai para
 * `localStorage`, `sessionStorage` nem cookie. Uma renovação em andamento é dividida por
 * todos que a pedirem, para nunca haver duas ao mesmo tempo.
 */
export function criarGerenciadorSessao(
  aoMudar: (estado: EstadoSessao) => void,
): GerenciadorSessao {
  let estado = ESTADO_INICIAL_SESSAO;
  let renovacaoEmAndamento: Promise<string> | undefined;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  /** Só avisa mudanças e agenda renovação entre `iniciar` e `descartar`. */
  let ouvindo = false;

  function mudar(novo: EstadoSessao) {
    estado = novo;
    clearTimeout(temporizador);
    if (!ouvindo) {
      return;
    }
    aoMudar(novo);
    if (novo.situacao === 'ativa') {
      temporizador = setTimeout(() => {
        renovar().catch(() => undefined);
      }, calcularAtrasoRenovacao(novo.sessao.validadeSegundos));
    }
  }

  async function executarRenovacao(): Promise<string> {
    try {
      const sessao = await renovarSessao();
      mudar({ situacao: 'ativa', sessao });
      return sessao.tokenAcesso;
    } catch (erro) {
      mudar({ situacao: 'encerrada' });
      throw erro;
    } finally {
      renovacaoEmAndamento = undefined;
    }
  }

  function renovar(): Promise<string> {
    renovacaoEmAndamento ??= executarRenovacao();
    return renovacaoEmAndamento;
  }

  return {
    async iniciar(sessaoRecemCriada) {
      ouvindo = true;
      if (sessaoRecemCriada) {
        mudar({ situacao: 'ativa', sessao: sessaoRecemCriada });
        return;
      }
      await renovar().catch(() => undefined);
    },

    async chamarAutenticado(chamada) {
      if (estado.situacao !== 'ativa') {
        throw new Error('Não há sessão ativa para esta chamada.');
      }
      try {
        return await chamada(estado.sessao.tokenAcesso);
      } catch (erro) {
        if (!temCodigo(erro, 'NAO_AUTENTICADO')) {
          throw erro;
        }
        return chamada(await renovar());
      }
    },

    async sair() {
      try {
        await sairNaApi();
      } finally {
        mudar({ situacao: 'encerrada' });
      }
    },

    descartar() {
      ouvindo = false;
      clearTimeout(temporizador);
    },
  };
}
