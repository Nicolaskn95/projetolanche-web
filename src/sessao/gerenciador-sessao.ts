import type { Sessao } from '@/contratos';
import { ehFalhaDeConexao, temCodigo } from '@/servicos/api/erro-api';
import { renovarSessao, sair as sairNaApi } from '@/servicos/autenticacao.servico';

/**
 * Situação da sessão vista pelas telas do painel (seção 5.2 do ARQUITETURA.md).
 * `semConexao`: a última renovação não chegou à API (rede ou 5xx) e está sendo repetida; a
 * tela continua aberta (decisão 1 da etapa 1). Só `SESSAO_INVALIDA`, ou outra recusa da API,
 * encerra a sessão.
 */
export type EstadoSessao =
  | { readonly situacao: 'verificando'; readonly semConexao: boolean }
  | { readonly situacao: 'ativa'; readonly sessao: Sessao; readonly semConexao: boolean }
  | { readonly situacao: 'encerrada' };

export const ESTADO_INICIAL_SESSAO: EstadoSessao = { situacao: 'verificando', semConexao: false };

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

/** Espera antes de cada nova tentativa sem conexão; da última em diante, repete a última. */
const ATRASOS_NOVA_TENTATIVA_MS = [2_000, 5_000, 10_000, 30_000] as const;

/** Milissegundos até tentar renovar de novo depois de `falhasSeguidas` falhas de conexão (1 ou mais). */
export function calcularAtrasoNovaTentativa(falhasSeguidas: number): number {
  const indice = Math.min(falhasSeguidas, ATRASOS_NOVA_TENTATIVA_MS.length) - 1;
  return ATRASOS_NOVA_TENTATIVA_MS[indice];
}

/**
 * O estado depois de uma renovação que falhou: sem conexão, o mesmo estado com o aviso;
 * qualquer outro erro (a API recusou a sessão), encerrada. Encerrada continua encerrada.
 */
function estadoAposFalha(estado: EstadoSessao, erro: unknown): EstadoSessao {
  if (estado.situacao === 'encerrada' || !ehFalhaDeConexao(erro)) {
    return { situacao: 'encerrada' };
  }
  return { ...estado, semConexao: true };
}

export interface GerenciadorSessao {
  /**
   * Com a sessão recém-criada pelo login ou cadastro, fica ativa com ela. Sem ela, renova
   * pelo cookie (ao abrir ou recarregar o painel); falhou, a sessão fica encerrada.
   */
  iniciar(sessaoRecemCriada?: Sessao): Promise<void>;
  /**
   * Faz a chamada com o token de acesso. Com `NAO_AUTENTICADO`, renova uma vez e repete;
   * qualquer outro erro, o da renovação ou o da repetição, chega a quem chamou.
   */
  chamarAutenticado<T>(chamada: (tokenAcesso: string) => Promise<T>): Promise<T>;
  /**
   * Renova agora e devolve o token de acesso novo; a falha segue a mesma regra da renovação
   * agendada. Uma renovação em andamento é aproveitada.
   */
  renovar(): Promise<string>;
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
  /** Falhas de conexão seguidas da renovação; volta a zero quando ela dá certo. */
  let falhasSeguidas = 0;
  /** Só avisa mudanças e agenda renovação entre `iniciar` e `descartar`. */
  let ouvindo = false;

  /** Troca o estado e avisa; com `atrasoRenovacao`, agenda a próxima renovação. */
  function mudar(novo: EstadoSessao, atrasoRenovacao?: number) {
    estado = novo;
    clearTimeout(temporizador);
    if (!ouvindo) {
      return;
    }
    aoMudar(novo);
    if (atrasoRenovacao !== undefined) {
      temporizador = setTimeout(() => {
        renovar().catch(() => undefined);
      }, atrasoRenovacao);
    }
  }

  /** Fica ativa com a sessão e renova pouco antes de a validade dela acabar. */
  function ativar(sessao: Sessao) {
    falhasSeguidas = 0;
    mudar({ situacao: 'ativa', sessao, semConexao: false }, calcularAtrasoRenovacao(sessao.validadeSegundos));
  }

  /** Sem conexão, mantém o estado com o aviso e tenta de novo; recusada, encerra. */
  function registrarFalha(erro: unknown) {
    falhasSeguidas += 1;
    const novo = estadoAposFalha(estado, erro);
    mudar(novo, novo.situacao === 'encerrada' ? undefined : calcularAtrasoNovaTentativa(falhasSeguidas));
  }

  async function executarRenovacao(): Promise<string> {
    try {
      const sessao = await renovarSessao();
      ativar(sessao);
      return sessao.tokenAcesso;
    } catch (erro) {
      registrarFalha(erro);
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
        ativar(sessaoRecemCriada);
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

    renovar,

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
