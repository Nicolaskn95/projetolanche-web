/*
 * O que o aparelho lembra do cliente em cada loja (RF04, RF16; dúvidas E2-7 e E2-1 revista):
 * nome, WhatsApp e os endereços já usados ali, na chave `projetolanche:cliente:<slug>`. Não é
 * contrato da API (ARQUITETURA-FRONTEND.md, seção 3.8): o que vem do armazenamento passa por
 * aqui antes de ser usado, e conteúdo inválido ou de outra versão é descartado. O armazenamento
 * pode falhar; aí não há registro e o checkout segue com o que o cliente digitar.
 */
import { z } from 'zod';

import { enderecoEntregaSchema, type EnderecoEntrega } from '@/contratos';
import { lerJson } from '@/utilitarios/ler-json';

const registroClienteSchema = z.object({
  versao: z.literal(1),
  /** Só para preencher o formulário: a validação é a do contrato, ao avançar. */
  nome: z.string(),
  whatsapp: z.string(),
  /** Sem taxa e sem zona: a taxa vem sempre do servidor (RF11, RNF08). */
  enderecos: z.array(enderecoEntregaSchema),
});

export interface RegistroCliente {
  readonly versao: 1;
  readonly nome: string;
  readonly whatsapp: string;
  readonly enderecos: readonly EnderecoEntrega[];
}

/** Sem registro que sirva: nada preenchido e nenhum endereço para escolher. */
export const SEM_REGISTRO: RegistroCliente = { versao: 1, nome: '', whatsapp: '', enderecos: [] };

/** O registro da loja do slug no aparelho, ou `SEM_REGISTRO` quando não há um que sirva. */
export function lerRegistroCliente(slug: string): RegistroCliente {
  try {
    const guardado = localStorage.getItem(`projetolanche:cliente:${slug}`);
    const resultado = registroClienteSchema.safeParse(guardado === null ? null : lerJson(guardado));
    return resultado.success ? resultado.data : SEM_REGISTRO;
  } catch {
    return SEM_REGISTRO;
  }
}
