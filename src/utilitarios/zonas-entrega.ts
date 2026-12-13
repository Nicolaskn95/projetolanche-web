import { z } from "zod";

import {
  centavosSchema,
  type ListaZonasEntrega,
  type SalvarZonaEntregaEntrada,
  salvarZonaEntregaEntradaSchema,
  type ZonaEntrega,
} from "@/contratos";

import { centavosEmTextoReais } from "./dinheiro";
import { comItemSalvo } from "./lista";
import { centavosDaMascara } from "./mascaras";

/*
 * Zonas de entrega (RF11) na tela do painel. A taxa é digitada em reais e vai em centavos.
 * Cidade e bairro vêm da consulta de CEP, a mesma do checkout, para o nome cadastrado ser o
 * do endereço do cliente; só quando ela não os traz são digitados. A tela não normaliza nem
 * compara nomes (quem decide se duas zonas são iguais é a API).
 */

export type TextosZona = Record<keyof SalvarZonaEntregaEntrada, string>;

/** O que a zona tem, como o formulário mostra; sem zona, os campos vazios de uma nova. */
export function textosDaZona(zona: ZonaEntrega | undefined): TextosZona {
  return zona === undefined
    ? { cidade: "", bairro: "", taxa: "" }
    : {
        cidade: zona.cidade,
        bairro: zona.bairro,
        taxa: centavosEmTextoReais(zona.taxa),
      };
}

/**
 * Dos campos lidos do formulário (taxa já limpa) para a entrada da rota. A taxa em branco
 * fica de fora (o esquema do formulário cobra), mas "0" e "0,00" valem como grátis.
 */
export function entradaDaZona(campos: Record<string, string>): unknown {
  const taxa = campos.taxa === "" ? undefined : centavosDaMascara(campos.taxa);
  return { cidade: campos.cidade, bairro: campos.bairro, taxa };
}

/** O esquema da rota, com a taxa obrigatória no formulário: o lojista digita 0 para grátis. */
export const esquemaFormularioZona = salvarZonaEntregaEntradaSchema.extend({
  taxa: z
    .number({ error: "Informe a taxa. Digite 0 para entrega grátis." })
    .pipe(centavosSchema),
});

/** Com a cidade e o bairro vindos do CEP: sem bairro, o que falta é o CEP, o único campo que o lojista pode mudar. */
export const esquemaZonaPeloCep = z
  .object({
    cidade: z.string(),
    bairro: z.string(),
    taxa: esquemaFormularioZona.shape.taxa,
  })
  .refine(({ bairro }) => bairro !== "", {
    path: ["cep"],
    error: "Informe um CEP do bairro.",
    // Confere também com a taxa errada: os dois erros aparecem juntos.
    when: () => true,
  });

/** Como a zona é chamada na tela e nos botões: o bairro e a cidade, que juntos a identificam. */
export function nomeDaZona({ bairro, cidade }: ZonaEntrega): string {
  return `${bairro}, ${cidade}`;
}

/** A zona devolvida pela API: troca no lugar a que já existe, ou entra no fim se é nova. */
export function comZonaSalva(
  lista: ListaZonasEntrega,
  salva: ZonaEntrega,
): ListaZonasEntrega {
  return { zonas: comItemSalvo(lista.zonas, salva) };
}

/** A lista sem a zona excluída. */
export function semZona(
  lista: ListaZonasEntrega,
  zonaId: string,
): ListaZonasEntrega {
  return { zonas: lista.zonas.filter((zona) => zona.id !== zonaId) };
}
