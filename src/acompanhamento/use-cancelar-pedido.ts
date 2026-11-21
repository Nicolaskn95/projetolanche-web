'use client';

import { useState } from 'react';

import type { PedidoPublico } from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { cancelarPedidoCliente, obterPedidoAcompanhamento } from '@/servicos/pedidos-publico.servico';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

/**
 * O cancelamento pelo cliente (RF19). No sucesso, `aoAtualizar` recebe o pedido já cancelado.
 * Recusado com TRANSICAO_STATUS_INVALIDA (a loja confirmou antes), relê o pedido para a tela
 * mostrar o status de agora e mostra a mensagem da API (ARQUITETURA-FRONTEND.md, seção 3.8).
 */
export function useCancelarPedido(slug: string, token: string, aoAtualizar: (pedido: PedidoPublico) => void) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function reler(): Promise<void> {
    await obterPedidoAcompanhamento(slug, token).then(aoAtualizar, () => undefined);
  }

  async function cancelar(): Promise<void> {
    setEnviando(true);
    setErro(null);
    try {
      aoAtualizar(await cancelarPedidoCliente(slug, token));
    } catch (recusa) {
      if (temCodigo(recusa, 'TRANSICAO_STATUS_INVALIDA')) {
        await reler();
      }
      setErro(mensagemDoErro(recusa));
    } finally {
      setEnviando(false);
    }
  }

  return { enviando, erro, cancelar };
}
