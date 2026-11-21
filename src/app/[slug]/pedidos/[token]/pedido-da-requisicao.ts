import { type PedidoPublico, tokenAcompanhamentoSchema } from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { obterPedidoAcompanhamento } from '@/servicos/pedidos-publico.servico';

/**
 * O pedido do token, ou `null` se não há pedido nele (PEDIDO_NAO_ENCONTRADO). Token fora do
 * formato do contrato não chega à API: também é pedido inexistente. Qualquer outro erro segue.
 */
export async function buscarPedidoDoToken(slug: string, token: string): Promise<PedidoPublico | null> {
  if (!tokenAcompanhamentoSchema.safeParse(token).success) {
    return null;
  }
  try {
    return await obterPedidoAcompanhamento(slug, token);
  } catch (erro) {
    if (temCodigo(erro, 'PEDIDO_NAO_ENCONTRADO')) {
      return null;
    }
    throw erro;
  }
}
