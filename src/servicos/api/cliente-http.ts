import type { ZodType } from 'zod';

import { type DefinicaoRota, respostaErroSchema } from '@/contratos';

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

async function lerJson(resposta: Response): Promise<unknown> {
  const texto = await resposta.text();
  try {
    return JSON.parse(texto);
  } catch (erro) {
    throw new ErroRespostaForaDoContrato(resposta.status, erro);
  }
}

/** Chama a rota do contrato e devolve status e corpo, sem interpretar o status. */
export async function enviar(
  rota: Pick<DefinicaoRota, 'metodo' | 'caminho'>,
): Promise<RespostaHttp> {
  const resposta = await fetch(new URL(rota.caminho, obterUrlBaseApi()), {
    method: rota.metodo,
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  return { status: resposta.status, corpo: await lerJson(resposta) };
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
  return new ErroApi(resposta.status, validarCorpo(respostaErroSchema, resposta));
}
