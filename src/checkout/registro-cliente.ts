/*
 * O que o aparelho lembra do cliente em cada loja (RF04, RF16; dúvidas E2-7 e E2-1 revista):
 * nome, WhatsApp e os endereços já usados ali, na chave `projetolanche:cliente:<slug>`. Não é
 * contrato da API (ARQUITETURA-FRONTEND.md, seção 3.8): o que vem do armazenamento passa por
 * aqui antes de ser usado, e conteúdo inválido ou de outra versão é descartado. É gravado quando
 * o pedido é criado. O armazenamento pode falhar; aí não há registro e o checkout segue com o
 * que o cliente digitar.
 */
import { z } from 'zod';

import {
  coordenadasSchema,
  enderecoEntregaSchema,
  type ClientePedidoEntrada,
  type Coordenadas,
  type EnderecoEntrega,
  type EntregaPedidoEntrada,
} from '@/contratos';
import { lerJson } from '@/utilitarios/ler-json';

/** Endereço lembrado: o texto e, se foi entrega por raio, o ponto que o cliente confirmou (p13). */
const enderecoLembradoSchema = enderecoEntregaSchema.extend({ pontoEntrega: coordenadasSchema.optional() });

export type EnderecoLembrado = EnderecoEntrega & { readonly pontoEntrega?: Coordenadas };

const registroClienteSchema = z.object({
  versao: z.literal(1),
  /** Só para preencher o formulário: a validação é a do contrato, ao avançar. */
  nome: z.string(),
  whatsapp: z.string(),
  /** Sem taxa e sem zona: a taxa vem sempre do servidor (RF11, RNF08). */
  enderecos: z.array(enderecoLembradoSchema),
});

export interface RegistroCliente {
  readonly versao: 1;
  readonly nome: string;
  readonly whatsapp: string;
  readonly enderecos: readonly EnderecoLembrado[];
}

/** Sem registro que sirva: nada preenchido e nenhum endereço para escolher. */
export const SEM_REGISTRO: RegistroCliente = { versao: 1, nome: '', whatsapp: '', enderecos: [] };

function chaveDoRegistro(slug: string): string {
  return `projetolanche:cliente:${slug}`;
}

/** O registro da loja do slug no aparelho, ou `SEM_REGISTRO` quando não há um que sirva. */
export function lerRegistroCliente(slug: string): RegistroCliente {
  try {
    const guardado = localStorage.getItem(chaveDoRegistro(slug));
    const resultado = registroClienteSchema.safeParse(guardado === null ? null : lerJson(guardado));
    return resultado.success ? resultado.data : SEM_REGISTRO;
  } catch {
    return SEM_REGISTRO;
  }
}

/** O mesmo endereço é o mesmo CEP, número e complemento (seção 3.8). */
function mesmoEndereco(a: EnderecoEntrega, b: EnderecoEntrega): boolean {
  return a.cep === b.cep && a.numero === b.numero && a.complemento === b.complemento;
}

/** O endereço do pedido como o aparelho o guarda: o texto, o ponto confirmado se houver e nunca a taxa (p13). */
function enderecoLembrado(entrega: Extract<EntregaPedidoEntrada, { tipo: 'delivery' }>): EnderecoLembrado {
  const { endereco, pontoEntrega } = entrega;
  return pontoEntrega == null ? endereco : { ...endereco, pontoEntrega };
}

/**
 * O registro depois do pedido criado: nome e WhatsApp do pedido e, no Delivery, o endereço
 * enviado no início da lista, no lugar de um igual a ele.
 */
function registroDepoisDoPedido(
  registro: RegistroCliente,
  cliente: ClientePedidoEntrada,
  entrega: EntregaPedidoEntrada,
): RegistroCliente {
  const enderecos =
    entrega.tipo === 'delivery'
      ? [enderecoLembrado(entrega), ...registro.enderecos.filter((endereco) => !mesmoEndereco(endereco, entrega.endereco))]
      : registro.enderecos;
  return { versao: 1, nome: cliente.nome, whatsapp: cliente.whatsapp, enderecos };
}

/** Lembra no aparelho, para a próxima compra nesta loja, o cliente e a entrega do pedido criado. */
export function gravarRegistroCliente(slug: string, cliente: ClientePedidoEntrada, entrega: EntregaPedidoEntrada): void {
  try {
    const registro = registroDepoisDoPedido(lerRegistroCliente(slug), cliente, entrega);
    localStorage.setItem(chaveDoRegistro(slug), JSON.stringify(registro));
  } catch {
    // Sem armazenamento, o cliente digita de novo na próxima compra.
  }
}
