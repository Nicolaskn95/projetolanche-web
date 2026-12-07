import type { ZodError } from 'zod';

import type { CodigoErro, DetalheErro } from '@/contratos';
import { ErroApi } from '@/servicos/api/erro-api';

/** Erros que um formulário mostra: um por campo e, se houver, um no topo. */
export interface ErrosFormulario {
  readonly campos: Readonly<Partial<Record<string, string>>>;
  readonly geral?: string;
}

export const SEM_ERROS: ErrosFormulario = { campos: {} };

/** Quando a resposta não chega ou não é a do contrato, não há `mensagem` da API para mostrar. */
export const MENSAGEM_FALHA_ENVIO =
  'Não foi possível concluir agora. Confira sua conexão e tente de novo.';

/** A `mensagem` da API, pronta para exibir; sem resposta do contrato, a de falha de envio. */
export function mensagemDoErro(erro: unknown): string {
  return erro instanceof ErroApi ? erro.mensagem : MENSAGEM_FALHA_ENVIO;
}

/** Códigos de erro que pertencem a um campo do formulário, e não ao formulário inteiro. */
const CAMPO_POR_CODIGO: Partial<Record<CodigoErro, string>> = {
  SLUG_INDISPONIVEL: 'slug',
  EMAIL_JA_CADASTRADO: 'email',
  ZONA_ENTREGA_DUPLICADA: 'bairro',
  CUPOM_CODIGO_DUPLICADO: 'codigo',
  SENHA_ATUAL_INCORRETA: 'senhaAtual',
};

/** Campos que chegam como foram digitados: a senha pode ter espaço nas pontas. */
const CAMPOS_SEM_APARAR = new Set(['senha', 'senhaAtual', 'novaSenha']);

/** Uma mensagem por campo, a primeira de cada um, só dos campos que o formulário tem. */
function mensagensPorCampo(
  detalhes: readonly DetalheErro[],
  campos: readonly string[],
): ErrosFormulario['campos'] {
  const resultado: Record<string, string> = {};
  for (const { campo, mensagem } of detalhes) {
    if (campos.includes(campo)) {
      resultado[campo] ??= mensagem;
    }
  }
  return resultado;
}

/** Erros do esquema Zod, reprovado no navegador antes do envio. */
export function errosDaValidacao(erro: ZodError): ErrosFormulario {
  const detalhes = erro.issues.map((problema) => ({
    campo: problema.path.join('.'),
    mensagem: problema.message,
  }));
  return { campos: mensagensPorCampo(detalhes, [...new Set(detalhes.map((d) => d.campo))]) };
}

/**
 * Erros de um envio recusado, decididos pelo `codigo` (seção 6 do ARQUITETURA.md): o código
 * de um campo vai para ele; `VALIDACAO` põe cada detalhe no seu campo e a mensagem no topo;
 * os demais vão para o topo.
 */
export function errosDoEnvio(erro: unknown, campos: readonly string[]): ErrosFormulario {
  if (!(erro instanceof ErroApi)) {
    return { campos: {}, geral: mensagemDoErro(erro) };
  }
  const campo = CAMPO_POR_CODIGO[erro.codigo];
  if (campo !== undefined && campos.includes(campo)) {
    return { campos: { [campo]: erro.mensagem } };
  }
  return { campos: mensagensPorCampo(erro.detalhes, campos), geral: erro.mensagem };
}

/** O primeiro campo com erro, na ordem do formulário, para receber o foco. */
export function primeiroCampoComErro(
  erros: ErrosFormulario,
  campos: readonly string[],
): string | undefined {
  return campos.find((campo) => erros.campos[campo] !== undefined);
}

/** Lê os campos de texto do formulário, sem espaços nas pontas (exceto a senha). */
export function lerCamposFormulario(formulario: HTMLFormElement): Record<string, string> {
  const valores: Record<string, string> = {};
  for (const [nome, valor] of new FormData(formulario)) {
    const texto = String(valor);
    valores[nome] = CAMPOS_SEM_APARAR.has(nome) ? texto : texto.trim();
  }
  return valores;
}
