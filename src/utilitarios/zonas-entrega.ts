import type { ListaZonasEntrega, SalvarZonaEntregaEntrada, ZonaEntrega } from '@/contratos';

import { centavosEmTextoReais, reaisParaCentavos } from './dinheiro';
import { comItemSalvo } from './lista';

/*
 * Zonas de entrega (RF11) na tela do painel. A taxa é digitada em reais e vai em centavos.
 * Cidade e bairro vão como foram digitados e voltam como a API os guardou: a tela não
 * normaliza nem compara nomes (quem decide se duas zonas são iguais é a API).
 */

export type TextosZona = Record<keyof SalvarZonaEntregaEntrada, string>;

/** O que a zona tem, como o formulário mostra; sem zona, os campos vazios de uma nova. */
export function textosDaZona(zona: ZonaEntrega | undefined): TextosZona {
  return zona === undefined
    ? { cidade: '', bairro: '', taxa: '' }
    : { cidade: zona.cidade, bairro: zona.bairro, taxa: centavosEmTextoReais(zona.taxa) };
}

/** Dos campos lidos do formulário (taxa já limpa) para a entrada da rota; vazia, a taxa é zero. */
export function entradaDaZona(campos: Record<string, string>): SalvarZonaEntregaEntrada {
  return { cidade: campos.cidade, bairro: campos.bairro, taxa: reaisParaCentavos(campos.taxa) };
}

/** Como a zona é chamada na tela e nos botões: o bairro e a cidade, que juntos a identificam. */
export function nomeDaZona({ bairro, cidade }: ZonaEntrega): string {
  return `${bairro}, ${cidade}`;
}

/** A zona devolvida pela API: troca no lugar a que já existe, ou entra no fim se é nova. */
export function comZonaSalva(lista: ListaZonasEntrega, salva: ZonaEntrega): ListaZonasEntrega {
  return { zonas: comItemSalvo(lista.zonas, salva) };
}

/** A lista sem a zona excluída. */
export function semZona(lista: ListaZonasEntrega, zonaId: string): ListaZonasEntrega {
  return { zonas: lista.zonas.filter((zona) => zona.id !== zonaId) };
}
