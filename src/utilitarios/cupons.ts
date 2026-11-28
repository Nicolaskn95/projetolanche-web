import type { Cupom, ListaCupons } from '@/contratos';

import { centavosEmTextoReais, formatarCentavos, reaisParaCentavos } from './dinheiro';
import { comItemSalvo } from './lista';

/*
 * Cupons do painel (RF27). O valor é digitado em reais e vai em centavos; a validade é uma data
 * civil (`AAAA-MM-DD`), formatada pelo texto e nunca por `Date`, que mudaria o dia pelo fuso do
 * navegador. O único tipo é o de valor fixo (o percentual aguarda a dúvida E5-1).
 */

export type TextosCupom = Record<'codigo' | 'valor' | 'validoAte' | 'subtotalMinimo' | 'limiteUsos', string>;

/** Reais como o campo mostra; zero (sem mínimo) fica em branco. */
function textoReaisOuVazio(centavos: number): string {
  return centavos === 0 ? '' : centavosEmTextoReais(centavos);
}

/** O que o cupom tem, como o formulário mostra; sem cupom, os campos vazios de um novo. */
export function textosDoCupom(cupom: Cupom | undefined): TextosCupom {
  if (cupom === undefined) {
    return { codigo: '', valor: '', validoAte: '', subtotalMinimo: '', limiteUsos: '' };
  }
  return {
    codigo: cupom.codigo,
    valor: centavosEmTextoReais(cupom.desconto.valor),
    validoAte: cupom.validoAte === null ? '' : cupom.validoAte,
    subtotalMinimo: textoReaisOuVazio(cupom.subtotalMinimo),
    limiteUsos: cupom.limiteUsos === null ? '' : String(cupom.limiteUsos),
  };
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
    desconto: { tipo: 'valor_fixo', valor: reaisParaCentavos(campos['desconto.valor']) },
    validoAte: validoAte === '' ? null : validoAte,
    subtotalMinimo: reaisParaCentavos(campos.subtotalMinimo),
    limiteUsos: limiteUsos === '' ? null : Number(limiteUsos),
    umUsoPorCliente: umUsoPorCliente !== undefined,
  };
}

export function rotuloDoDesconto({ desconto }: Cupom): string {
  return formatarCentavos(desconto.valor);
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

/** O cupom devolvido pela API: troca no lugar o que já existe, ou entra no fim se é novo. */
export function comCupomSalvo(lista: ListaCupons, salvo: Cupom): ListaCupons {
  return { cupons: comItemSalvo(lista.cupons, salvo) };
}

/** A lista sem o cupom excluído. */
export function semCupom(lista: ListaCupons, cupomId: string): ListaCupons {
  return { cupons: lista.cupons.filter((cupom) => cupom.id !== cupomId) };
}
