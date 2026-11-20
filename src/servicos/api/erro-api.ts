import type { CodigoErro, DetalheErro, RespostaErro } from '@/contratos';

/**
 * Erro devolvido pela API no padrão de `respostaErroSchema` (seção 6 do ARQUITETURA.md).
 * As telas decidem o que fazer pelo `codigo`, nunca pelo texto; `mensagem` já vem pronta
 * para exibir.
 */
export class ErroApi extends Error {
  readonly name = 'ErroApi';
  readonly status: number;
  readonly codigo: CodigoErro;
  readonly mensagem: string;
  readonly detalhes: readonly DetalheErro[];

  constructor(status: number, resposta: RespostaErro) {
    super(resposta.mensagem);
    this.status = status;
    this.codigo = resposta.codigo;
    this.mensagem = resposta.mensagem;
    this.detalhes = resposta.detalhes;
  }
}

/**
 * A API respondeu algo que o contrato não prevê: corpo que não é JSON, ou JSON fora do
 * esquema esperado para aquele status. Indica falha de infraestrutura ou divergência entre
 * as cópias dos contratos, não um erro de negócio.
 */
export class ErroRespostaForaDoContrato extends Error {
  readonly name = 'ErroRespostaForaDoContrato';
  readonly status: number;

  constructor(status: number, causa: unknown) {
    super(`A API respondeu com status ${status} fora do contrato.`, { cause: causa });
    this.status = status;
  }
}

/** Diz se o erro é um `ErroApi` com o código dado. É assim que as telas decidem pelo erro. */
export function temCodigo(erro: unknown, codigo: CodigoErro): erro is ErroApi {
  return erro instanceof ErroApi && erro.codigo === codigo;
}

/** Primeiro status de erro do servidor: daí para cima a falha é dele, não do pedido. */
const PRIMEIRO_STATUS_ERRO_SERVIDOR = 500;

/**
 * Diz se o erro é de conexão, e não uma resposta da API sobre o pedido: a requisição não saiu
 * (o `fetch` lança `TypeError`) ou a API, ou um proxy na frente dela, respondeu 5xx. Repetir
 * mais tarde pode dar certo.
 */
export function ehFalhaDeConexao(erro: unknown): boolean {
  if (erro instanceof ErroApi || erro instanceof ErroRespostaForaDoContrato) {
    return erro.status >= PRIMEIRO_STATUS_ERRO_SERVIDOR;
  }
  return erro instanceof TypeError;
}
