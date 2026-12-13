import type { ErrosFormulario } from './erros-formulario';
import { abaDoCampo, type AbaLoja, type ParteLoja } from './rascunho-loja';

/** Os erros da tela Loja, por parte: mexer numa parte só apaga os erros dela. */
export type ErrosPorParte = Readonly<Partial<Record<ParteLoja, ErrosFormulario>>>;

export function camposComErro(erros: ErrosPorParte): ErrosFormulario['campos'] {
  return Object.assign({}, ...Object.values(erros).map(({ campos }) => campos)) as ErrosFormulario['campos'];
}

export function semErrosDaParte(erros: ErrosPorParte, parte: ParteLoja): ErrosPorParte {
  return Object.fromEntries(Object.entries(erros).filter(([outra]) => outra !== parte));
}

export function abasComErro(erros: ErrosPorParte): ReadonlySet<AbaLoja> {
  return new Set(Object.keys(camposComErro(erros)).map(abaDoCampo));
}

export const CONFIRA_OS_CAMPOS = 'Confira os campos marcados.';

/** A mensagem da barra: cada falha com as partes que não foram salvas; só erro de campo, o pedido para conferir. */
export function mensagemDosErros(erros: ErrosPorParte, nomes: Readonly<Record<ParteLoja, string>>): string | undefined {
  const partes = Object.entries(erros) as [ParteLoja, ErrosFormulario][];
  if (partes.length === 0) {
    return undefined;
  }
  const mensagens = new Set(partes.flatMap(([, { geral }]) => (geral === undefined ? [] : [geral])));
  const quais = (mensagem: string) => partes.filter(([, { geral }]) => geral === mensagem).map(([parte]) => nomes[parte]);
  return mensagens.size === 0 ? CONFIRA_OS_CAMPOS : [...mensagens].map((mensagem) => `${quais(mensagem).join(', ')}: ${mensagem}`).join(' ');
}

/** Para onde levar o foco: o primeiro campo com erro da aba aberta; sem nenhum nela, o primeiro das outras. */
export function campoParaFocar(erros: ErrosPorParte, campos: readonly string[], aba: AbaLoja): string | undefined {
  const comErro = camposComErro(erros);
  const errados = campos.filter((campo) => comErro[campo] !== undefined);
  return [...errados.filter((campo) => abaDoCampo(campo) === aba), ...errados][0];
}
