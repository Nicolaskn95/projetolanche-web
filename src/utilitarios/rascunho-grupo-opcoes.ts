import type { GrupoOpcoes } from '@/contratos';

import { centavosEmTextoReais, reaisParaCentavos } from './dinheiro';
import { comItemMovido } from './lista';

/*
 * O grupo de opções enquanto o lojista o edita: os campos como texto, do jeito que estão na
 * tela, e as opções na ordem da tela. Só `entradaDoRascunho` o converte para a entrada da
 * rota, que o esquema do contrato valida.
 */

export interface OpcaoRascunho {
  /** Identifica a opção na tela: o `id` da opção salva, ou `nova-N` para a criada agora. */
  readonly chave: string;
  /** Presente só na opção que já existe no grupo salvo. */
  readonly id?: string;
  readonly nome: string;
  /** Preço adicional em reais, como digitado (já limpo): "4,50". */
  readonly preco: string;
  readonly esgotada: boolean;
}

export interface GrupoRascunho {
  readonly nome: string;
  readonly minimo: string;
  readonly maximo: string;
  readonly opcoes: readonly OpcaoRascunho[];
  /** Quantas opções novas já foram criadas no rascunho, para a chave não se repetir. */
  readonly criadas: number;
}

/** Campos da opção que o lojista muda. */
export type MudancaOpcao = Partial<Pick<OpcaoRascunho, 'nome' | 'preco' | 'esgotada'>>;

/** Uma opção nova, em branco, no fim da lista. */
export function comOpcaoNova(rascunho: GrupoRascunho): GrupoRascunho {
  const nova = { chave: `nova-${rascunho.criadas}`, nome: '', preco: '', esgotada: false };
  return { ...rascunho, opcoes: [...rascunho.opcoes, nova], criadas: rascunho.criadas + 1 };
}

/** O rascunho de um grupo salvo, para editar; sem grupo, o de um grupo novo, com uma opção. */
export function rascunhoDoGrupo(grupo?: GrupoOpcoes): GrupoRascunho {
  if (!grupo) {
    return comOpcaoNova({ nome: '', minimo: '0', maximo: '1', opcoes: [], criadas: 0 });
  }
  return {
    nome: grupo.nome,
    minimo: String(grupo.minimo),
    maximo: String(grupo.maximo),
    opcoes: grupo.opcoes.map(({ id, nome, precoAdicional, esgotada }) => ({
      chave: id,
      id,
      nome,
      preco: centavosEmTextoReais(precoAdicional),
      esgotada,
    })),
    criadas: 0,
  };
}

export function comOpcaoAlterada(rascunho: GrupoRascunho, chave: string, mudanca: MudancaOpcao): GrupoRascunho {
  const opcoes = rascunho.opcoes.map((opcao) => (opcao.chave === chave ? { ...opcao, ...mudanca } : opcao));
  return { ...rascunho, opcoes };
}

export function semOpcao(rascunho: GrupoRascunho, chave: string): GrupoRascunho {
  return { ...rascunho, opcoes: rascunho.opcoes.filter((opcao) => opcao.chave !== chave) };
}

/** A opção uma posição acima (-1) ou abaixo (1); a ordem da tela é a ordem enviada. */
export function comOpcaoMovida(rascunho: GrupoRascunho, chave: string, deslocamento: -1 | 1): GrupoRascunho {
  const indice = rascunho.opcoes.findIndex((opcao) => opcao.chave === chave);
  return { ...rascunho, opcoes: comItemMovido(rascunho.opcoes, indice, deslocamento) };
}

/**
 * A entrada da rota de criar ou de editar o grupo: números, preço em centavos, as opções na
 * ordem da tela e o `id` só nas que já existem.
 */
export function entradaDoRascunho({ nome, minimo, maximo, opcoes }: GrupoRascunho) {
  return {
    nome,
    minimo: Number(minimo),
    maximo: Number(maximo),
    opcoes: opcoes.map(({ id, nome: nomeOpcao, preco, esgotada }) => ({
      ...(id === undefined ? {} : { id }),
      nome: nomeOpcao,
      precoAdicional: reaisParaCentavos(preco),
      esgotada,
    })),
  };
}

/** Os caminhos que podem ter erro, na ordem da tela (o foco vai para o primeiro). */
export function camposDoRascunho({ opcoes }: GrupoRascunho): string[] {
  return [
    'nome',
    'minimo',
    'maximo',
    'opcoes',
    ...opcoes.flatMap((_opcao, indice) => [`opcoes.${indice}.nome`, `opcoes.${indice}.precoAdicional`]),
  ];
}
