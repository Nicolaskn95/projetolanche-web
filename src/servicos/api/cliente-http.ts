import type { ZodType } from 'zod';

import { type DefinicaoRota, respostaErroSchema } from '@/contratos';

import { avisarPainelSomenteLeitura } from './aviso-somente-leitura';
import { ErroApi, ErroRespostaForaDoContrato } from './erro-api';

/** Status e corpo JSON de uma resposta, ainda sem validação. */
export interface RespostaHttp {
  readonly status: number;
  readonly corpo: unknown;
}

/**
 * Base da API (seção 3.3): no navegador, `NEXT_PUBLIC_URL_API`; no servidor do Next.js,
 * `URL_API_INTERNA`. É a origem, sem caminho: o caminho completo vem do contrato.
 */
export function obterUrlBaseApi(): string {
  const [nome, valor] =
    typeof window === 'undefined'
      ? ['URL_API_INTERNA', process.env.URL_API_INTERNA]
      : ['NEXT_PUBLIC_URL_API', process.env.NEXT_PUBLIC_URL_API];
  if (!valor) {
    throw new Error(`A variável de ambiente ${nome} não está configurada.`);
  }
  return valor;
}

/** Arquivo de uma rota com `entrada.arquivo`: o campo do multipart e o conteúdo. */
export interface ArquivoEnvio {
  readonly campo: string;
  readonly conteudo: Blob;
}

interface OpcoesEnvioComuns {
  /** Valor de cada trecho `:nome` do caminho da rota. */
  readonly parametros?: Readonly<Record<string, string>>;
  /** Token de acesso da sessão, enviado em `Authorization: Bearer`. */
  readonly tokenAcesso?: string;
}

/**
 * O que uma chamada leva além da rota. Todos os campos são opcionais, mas uma chamada leva
 * corpo JSON (`entrada.corpo`) ou arquivo em `multipart/form-data` (`entrada.arquivo`), nunca os dois.
 */
export type OpcoesEnvio = OpcoesEnvioComuns &
  (
    | { readonly corpo?: unknown; readonly arquivo?: never }
    | { readonly arquivo: ArquivoEnvio; readonly corpo?: never }
  );

/** Rotas cujo cookie de renovação precisa ir e voltar (seção 3.3). */
const PREFIXO_ROTAS_AUTENTICACAO = '/api/autenticacao/';

/** Status de sucesso que nunca tem corpo. */
const STATUS_SEM_CORPO = 204;

function montarCaminho(caminho: string, parametros: OpcoesEnvio['parametros'] = {}): string {
  return caminho.replace(/:(\w+)/g, (_trecho, nome: string) => {
    const valor = parametros[nome];
    if (valor === undefined) {
      throw new Error(`Falta o parâmetro de caminho ${nome} para ${caminho}.`);
    }
    return encodeURIComponent(valor);
  });
}

function montarCabecalhos({ corpo, tokenAcesso }: OpcoesEnvio): Headers {
  const cabecalhos = new Headers({ Accept: 'application/json' });
  if (corpo !== undefined) {
    cabecalhos.set('Content-Type', 'application/json');
  }
  if (tokenAcesso !== undefined) {
    cabecalhos.set('Authorization', `Bearer ${tokenAcesso}`);
  }
  return cabecalhos;
}

/** O corpo da requisição: JSON, multipart com o arquivo, ou nenhum. */
function montarCorpo({ corpo, arquivo }: OpcoesEnvio): BodyInit | undefined {
  if (arquivo !== undefined) {
    const formulario = new FormData();
    formulario.append(arquivo.campo, arquivo.conteudo);
    return formulario;
  }
  return corpo === undefined ? undefined : JSON.stringify(corpo);
}

async function lerJson(resposta: Response): Promise<unknown> {
  const texto = await resposta.text();
  try {
    return JSON.parse(texto);
  } catch (erro) {
    throw new ErroRespostaForaDoContrato(resposta.status, erro);
  }
}

/**
 * Chama a rota do contrato e devolve status e corpo, sem interpretar o status.
 * Uma resposta 204 não tem o corpo lido.
 */
export async function enviar(
  rota: Pick<DefinicaoRota, 'metodo' | 'caminho'>,
  opcoes: OpcoesEnvio = {},
): Promise<RespostaHttp> {
  const caminho = montarCaminho(rota.caminho, opcoes.parametros);
  const resposta = await fetch(new URL(caminho, obterUrlBaseApi()), {
    method: rota.metodo,
    headers: montarCabecalhos(opcoes),
    body: montarCorpo(opcoes),
    cache: 'no-store',
    credentials: rota.caminho.startsWith(PREFIXO_ROTAS_AUTENTICACAO) ? 'include' : undefined,
  });
  if (resposta.status === STATUS_SEM_CORPO) {
    return { status: resposta.status, corpo: undefined };
  }
  return { status: resposta.status, corpo: await lerJson(resposta) };
}

/** Rota cujo sucesso tem corpo, validado por `saida.corpo`. */
export type RotaComCorpo<T> = Pick<DefinicaoRota, 'metodo' | 'caminho'> & {
  readonly saida: { readonly status: 200 | 201; readonly corpo: ZodType<T> };
};

/** Rota cujo sucesso é 204, sem corpo. */
type RotaSemCorpo = Pick<DefinicaoRota, 'metodo' | 'caminho'> & {
  readonly saida: { readonly status: typeof STATUS_SEM_CORPO };
};

/** Envia e devolve a resposta só se o status for o de sucesso da rota; senão lança o erro dela. */
async function enviarEsperandoSucesso(
  rota: Pick<DefinicaoRota, 'metodo' | 'caminho' | 'saida'>,
  opcoes?: OpcoesEnvio,
): Promise<RespostaHttp> {
  const resposta = await enviar(rota, opcoes);
  if (resposta.status !== rota.saida.status) {
    throw erroDaResposta(resposta);
  }
  return resposta;
}

/**
 * Chama a rota e devolve o corpo de sucesso validado pelo contrato. Qualquer outro status
 * vira `ErroApi` (ou `ErroRespostaForaDoContrato`, se o corpo não for o de erro).
 */
export async function chamarRotaComCorpo<T>(
  rota: RotaComCorpo<T>,
  opcoes?: OpcoesEnvio,
): Promise<T> {
  return validarCorpo(rota.saida.corpo, await enviarEsperandoSucesso(rota, opcoes));
}

/** Chama uma rota que responde 204; qualquer outro status vira erro, como em `chamarRotaComCorpo`. */
export async function chamarRotaSemCorpo(rota: RotaSemCorpo, opcoes?: OpcoesEnvio): Promise<void> {
  await enviarEsperandoSucesso(rota, opcoes);
}

/** Valida o corpo com o esquema do contrato. É o único ponto em que a resposta entra. */
export function validarCorpo<T>(esquema: ZodType<T>, resposta: RespostaHttp): T {
  const resultado = esquema.safeParse(resposta.corpo);
  if (!resultado.success) {
    throw new ErroRespostaForaDoContrato(resposta.status, resultado.error);
  }
  return resultado.data;
}

/** Converte uma resposta de erro no padrão `respostaErroSchema` em `ErroApi`. */
export function erroDaResposta(resposta: RespostaHttp): ErroApi {
  const erro = new ErroApi(resposta.status, validarCorpo(respostaErroSchema, resposta));
  if (erro.codigo === 'PAINEL_SOMENTE_LEITURA') {
    avisarPainelSomenteLeitura();
  }
  return erro;
}

/**
 * Função de serviço de uma rota que altera um item pelo identificador do caminho
 * (`:categoriaId`, `:produtoId`, `:zonaId`) e devolve o item já alterado.
 */
export function alterarPeloId<R, E>(parametro: string, rota: RotaComCorpo<R>) {
  return (tokenAcesso: string, id: string, corpo: E): Promise<R> =>
    chamarRotaComCorpo(rota, { tokenAcesso, parametros: { [parametro]: id }, corpo });
}
