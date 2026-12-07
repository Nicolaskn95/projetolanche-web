import type { ListaPlanos, Plano } from '@/contratos';

import { centavosEmTextoReais } from './dinheiro';
import { comItemSalvo } from './lista';
import { centavosDaMascara } from './mascaras';

/*
 * Planos do Super Admin (RF31). O valor mensal é digitado em reais e vai em centavos, pela mesma
 * função dos cupons ("49,90" vira 4990).
 */

export interface TextosPlano {
  readonly nome: string;
  readonly valorMensal: string;
}

/** O que o plano tem, como o formulário mostra; sem plano, os campos vazios de um novo. */
export function textosDoPlano(plano: Plano | undefined): TextosPlano {
  return plano === undefined
    ? { nome: '', valorMensal: '' }
    : { nome: plano.nome, valorMensal: centavosEmTextoReais(plano.valorMensal) };
}

/** Dos campos do formulário (valor em reais já limpo) para a entrada da rota; valor em branco vira zero. */
export function entradaDoPlano({ nome, valorMensal }: Record<string, string>): unknown {
  return { nome, valorMensal: centavosDaMascara(valorMensal) };
}

/** O plano devolvido pela API: troca no lugar o que já existe, ou entra no fim se é novo. */
export function comPlanoSalvo(lista: ListaPlanos, salvo: Plano): ListaPlanos {
  return { planos: comItemSalvo(lista.planos, salvo) };
}
