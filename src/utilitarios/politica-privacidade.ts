import { MARCADOR_NOME_LOJA, MARCADOR_TELEFONE_LOJA } from '@/contratos/comum/politica-privacidade';

import { formatarTelefone } from './formatar-contato';

/** Data da última atualização do texto da política, mostrada na página (aprovada pelo dono em 30/11/2026). */
export const DATA_ATUALIZACAO_POLITICA = '30/11/2026';

export interface DadosControladora {
  readonly nome: string;
  readonly telefone: string | null;
}

export interface TrechoTexto {
  readonly texto: string;
  readonly negrito: boolean;
}

export type BlocoPolitica =
  | { readonly tipo: 'titulo'; readonly nivel: 2 | 3; readonly texto: readonly TrechoTexto[] }
  | { readonly tipo: 'paragrafo'; readonly texto: readonly TrechoTexto[] }
  | { readonly tipo: 'lista'; readonly itens: readonly (readonly TrechoTexto[])[] }
  | {
      readonly tipo: 'tabela';
      readonly cabecalho: readonly (readonly TrechoTexto[])[];
      readonly linhas: readonly (readonly (readonly TrechoTexto[])[])[];
    };

/**
 * Troca os marcadores do texto pela loja controladora (RNF09, E7-4). Sem telefone, a linha
 * inteira do marcador do telefone sai (E7-10 (a)).
 */
export function preencherPolitica(texto: string, loja: DadosControladora): string {
  const comTelefone =
    loja.telefone === null
      ? texto
          .split('\n')
          .filter((linha) => !linha.includes(MARCADOR_TELEFONE_LOJA))
          .join('\n')
      : texto.replaceAll(MARCADOR_TELEFONE_LOJA, formatarTelefone(loja.telefone));
  return comTelefone.replaceAll(MARCADOR_NOME_LOJA, () => loja.nome);
}

/** Separa o texto em trechos comuns e em negrito (`**assim**`). */
function trechos(texto: string): TrechoTexto[] {
  return texto
    .split('**')
    .map((parte, indice) => ({ texto: parte, negrito: indice % 2 === 1 }))
    .filter((trecho) => trecho.texto !== '');
}

function celulas(linha: string): TrechoTexto[][] {
  return linha
    .trim()
    .slice(1, -1)
    .split('|')
    .map((celula) => trechos(celula.trim()));
}

const SEPARADOR_TABELA = /^\|[\s|:-]+\|$/;

function tipoDaLinha(linha: string): 'branco' | 'titulo' | 'item' | 'tabela' | 'texto' {
  if (linha.trim() === '') return 'branco';
  if (linha.startsWith('## ') || linha.startsWith('### ')) return 'titulo';
  if (linha.startsWith('- ')) return 'item';
  if (linha.startsWith('|')) return 'tabela';
  return 'texto';
}

function blocoDoGrupo(tipo: 'item' | 'tabela' | 'texto', linhas: readonly string[]): BlocoPolitica {
  if (tipo === 'item') return { tipo: 'lista', itens: linhas.map((linha) => trechos(linha.slice(2))) };
  if (tipo === 'tabela') {
    const [cabecalho, ...corpo] = linhas.filter((linha) => !SEPARADOR_TABELA.test(linha.trim()));
    return { tipo: 'tabela', cabecalho: celulas(cabecalho), linhas: corpo.map(celulas) };
  }
  return { tipo: 'paragrafo', texto: trechos(linhas.join(' ')) };
}

/**
 * O Markdown simples da política (títulos `##` e `###`, listas com `- `, negrito e uma tabela)
 * em blocos para a tela. Linhas seguidas do mesmo tipo formam um bloco só.
 */
export function interpretarPolitica(texto: string): BlocoPolitica[] {
  const blocos: BlocoPolitica[] = [];
  let tipoAtual: 'item' | 'tabela' | 'texto' | null = null;
  let grupo: string[] = [];
  const fecharGrupo = () => {
    if (tipoAtual !== null) blocos.push(blocoDoGrupo(tipoAtual, grupo));
    tipoAtual = null;
    grupo = [];
  };
  for (const linha of texto.split('\n')) {
    const tipo = tipoDaLinha(linha);
    if (tipo === 'titulo') {
      fecharGrupo();
      blocos.push({ tipo: 'titulo', nivel: linha.startsWith('### ') ? 3 : 2, texto: trechos(linha.replace(/^#+ /, '')) });
    } else if (tipo === 'branco') {
      fecharGrupo();
    } else {
      if (tipo !== tipoAtual) fecharGrupo();
      tipoAtual = tipo;
      grupo.push(linha);
    }
  }
  fecharGrupo();
  return blocos;
}
