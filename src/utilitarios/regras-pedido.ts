import type { AtualizarRegrasPedidoEntrada } from '@/contratos';

import { centavosEmTextoReais, reaisParaCentavos } from './dinheiro';

/*
 * Regras de pedido (RF25) no formulário do painel: o lojista lê e digita o mínimo em reais e
 * os tempos em minutos; a API recebe centavos e minutos inteiros, com tempo não informado
 * como `null`. Os nomes dos campos são os da entrada da rota, para o erro da API cair no
 * campo certo.
 */

export type TextosRegrasPedido = Record<keyof AtualizarRegrasPedidoEntrada, string>;

function textoDoTempo(minutos: number | null): string {
  return minutos === null ? '' : String(minutos);
}

function tempoDoTexto(texto: string): number | null {
  return texto === '' ? null : Number(texto);
}

/** O que a loja tem, como o formulário mostra. */
export function textosDasRegras(regras: AtualizarRegrasPedidoEntrada): TextosRegrasPedido {
  return {
    pedidoMinimo: centavosEmTextoReais(regras.pedidoMinimo),
    tempoEstimadoEntregaMinutos: textoDoTempo(regras.tempoEstimadoEntregaMinutos),
    tempoEstimadoRetiradaMinutos: textoDoTempo(regras.tempoEstimadoRetiradaMinutos),
  };
}

/** Do que foi digitado (já limpo) para a entrada da rota; a validação é a do contrato. */
export function entradaDasRegras(textos: TextosRegrasPedido): AtualizarRegrasPedidoEntrada {
  return {
    pedidoMinimo: reaisParaCentavos(textos.pedidoMinimo),
    tempoEstimadoEntregaMinutos: tempoDoTexto(textos.tempoEstimadoEntregaMinutos),
    tempoEstimadoRetiradaMinutos: tempoDoTexto(textos.tempoEstimadoRetiradaMinutos),
  };
}
