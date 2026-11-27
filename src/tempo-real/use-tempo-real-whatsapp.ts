'use client';

import { type CargaWhatsappAtualizado, eventoWhatsappAtualizado } from '@/contratos';

import { useFuncaoEstavel } from '@/ganchos/use-funcao-estavel';

import { ouvinte } from './conexao-tempo-real';
import { useOuvirCanalPainel } from './use-ouvir-canal-painel';

/**
 * O canal `/painel` da tela de WhatsApp (RF30, seção 11.12): a cada connect chama `reler`;
 * `whatsapp:atualizado` chega a `aoAtualizar` já validado, e a carga fora do contrato é descartada
 * e provoca `reler`. Reutiliza a conexão única do `ProvedorTempoRealPainel` quando presente.
 */
export function useTempoRealWhatsapp(reler: () => void, aoAtualizar: (carga: CargaWhatsappAtualizado) => void) {
  const atualizou = useFuncaoEstavel(aoAtualizar);
  useOuvirCanalPainel(reler, () => [ouvinte(eventoWhatsappAtualizado, (carga) => atualizou(carga))]);
}
