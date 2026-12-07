import type { Cupom, ListaCupons } from '@/contratos';

import { centavosEmTextoReais, formatarCentavos } from './dinheiro';
import { comItemSalvo } from './lista';
import { centavosDaMascara } from './mascaras';

/*
 * Cupons do painel (RF27). O valor é digitado em reais e vai em centavos; a validade é uma data
 * civil (`AAAA-MM-DD`), formatada pelo texto e nunca por `Date`, que mudaria o dia pelo fuso do
 * navegador. O valor fixo é digitado em reais e vai em centavos; o percentual (inteiro de 1 a 100, E5-1) vai como está.
 */

export type TextosCupom = Record<'tipo' | 'codigo' | 'valor' | 'validoAte' | 'subtotalMinimo' | 'limiteUsos', string>;

/** O valor que o campo mostra: reais do valor fixo ou o número do percentual. */
function textoDoValor({ desconto }: Cupom): string {
  return desconto.tipo === 'percentual' ? String(desconto.valor) : centavosEmTextoReais(desconto.valor);
}

/** Reais como o campo mostra; zero (sem mínimo) fica em branco. */
function textoReaisOuVazio(centavos: number): string {
  return centavos === 0 ? '' : centavosEmTextoReais(centavos);
}

/** O que o cupom tem, como o formulário mostra; sem cupom, os campos vazios de um novo. */
export function textosDoCupom(cupom: Cupom | undefined): TextosCupom {
  if (cupom === undefined) {
    return { tipo: 'valor_fixo', codigo: '', valor: '', validoAte: '', subtotalMinimo: '', limiteUsos: '' };
  }
  return {
    tipo: cupom.desconto.tipo,
    codigo: cupom.codigo,
    valor: textoDoValor(cupom),
    validoAte: cupom.validoAte === null ? '' : cupom.validoAte,
    subtotalMinimo: textoReaisOuVazio(cupom.subtotalMinimo),
    limiteUsos: cupom.limiteUsos === null ? '' : String(cupom.limiteUsos),
  };
}

/** Percentual digitado: vírgula vira ponto (15,5 fica fracionário e o contrato o recusa); vazio é zero. */
function descontoDoCampo(tipo: string, texto: string) {
  return tipo === 'percentual'
    ? { tipo, valor: Number(texto.replace(',', '.')) }
    : { tipo: 'valor_fixo', valor: centavosDaMascara(texto) };
}

/**
 * Dos campos lidos do formulário (valores em reais já limpos) para a entrada da rota. Valor em
 * branco vira zero, que o contrato recusa com a mensagem do campo; validade e limite vazios
 * vão como `null`, mínimo vazio como zero.
 */
export function entradaDoCupom(campos: Record<string, string>): unknown {
  const { codigo, validoAte, limiteUsos, umUsoPorCliente } = campos;
  return {
    codigo,
    desconto: descontoDoCampo(campos.tipo, campos['desconto.valor']),
    validoAte: validoAte === '' ? null : validoAte,
    subtotalMinimo: centavosDaMascara(campos.subtotalMinimo),
    limiteUsos: limiteUsos === '' ? null : Number(limiteUsos),
    umUsoPorCliente: umUsoPorCliente !== undefined,
  };
}

export function rotuloDoDesconto({ desconto }: Cupom): string {
  return desconto.tipo === 'percentual' ? `${desconto.valor}%` : formatarCentavos(desconto.valor);
}

/** "Até 30/11/2026" a partir de `2026-11-30`, sem passar por `Date`. */
export function rotuloDaValidade(validoAte: string | null): string {
  if (validoAte === null) {
    return 'Sem validade';
  }
  const [ano, mes, dia] = validoAte.split('-');
  return `Até ${dia}/${mes}/${ano}`;
}

export function rotuloDoMinimo(subtotalMinimo: number): string {
  return subtotalMinimo === 0 ? 'Sem mínimo' : formatarCentavos(subtotalMinimo);
}

export function rotuloDoLimite({ limiteUsos, usosRealizados }: Cupom): string {
  return limiteUsos === null ? 'Sem limite' : `${usosRealizados} de ${limiteUsos} usos`;
}

export type SituacaoCupom = 'ativo' | 'inativo' | 'vencido';

export const ROTULOS_SITUACAO_CUPOM: Record<SituacaoCupom, string> = {
  ativo: 'Ativo',
  inativo: 'Inativo',
  vencido: 'Vencido',
};

/**
 * Situação do cupom na data civil `hoje` (`AAAA-MM-DD`, no fuso da loja): desativado é `inativo`;
 * ativo com validade anterior a `hoje` é `vencido`; nos demais casos, `ativo`.
 */
export function situacaoDoCupom({ ativo, validoAte }: Pick<Cupom, 'ativo' | 'validoAte'>, hoje: string): SituacaoCupom {
  if (!ativo) {
    return 'inativo';
  }
  if (validoAte !== null && validoAte < hoje) {
    return 'vencido';
  }
  return 'ativo';
}

/** O cupom devolvido pela API: troca no lugar o que já existe, ou entra no fim se é novo. */
export function comCupomSalvo(lista: ListaCupons, salvo: Cupom): ListaCupons {
  return { cupons: comItemSalvo(lista.cupons, salvo) };
}

/** A lista sem o cupom excluído. */
export function semCupom(lista: ListaCupons, cupomId: string): ListaCupons {
  return { cupons: lista.cupons.filter((cupom) => cupom.id !== cupomId) };
}
