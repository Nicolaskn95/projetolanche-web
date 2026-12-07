import type { ListaCanceladosAutomaticamente, PedidoPainel } from '@/contratos';
import type { EstadoRecurso } from '@/ganchos/use-recurso-da-sessao';
import { TEXTO_DADOS_CLIENTE_EXCLUIDOS } from '@/utilitarios/cliente-excluido';
import { horaNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { pagamentoParaLer } from '@/utilitarios/pedidos-kanban';

import { ListaDoDia } from './lista-do-dia';

const TEXTOS = {
  carregando: 'Carregando os cancelados automaticamente…',
  falha: 'Não foi possível abrir os cancelados automaticamente de hoje.',
  vazia: 'Nenhum cancelamento automático hoje.',
} as const;

/** Uma linha: o pedido, o cliente, a forma de pagamento, o total e a hora em que o servidor cancelou. */
function LinhaDeCancelado({ pedido }: { readonly pedido: PedidoPainel }) {
  return (
    <li className="flex flex-col gap-1 border-t border-borda px-4 py-3 first:border-t-0">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-titulo text-lg font-extrabold tabular-nums">#{pedido.numero}</span>
        <span className="min-w-0 flex-1 font-semibold break-words">{pedido.cliente === null ? TEXTO_DADOS_CLIENTE_EXCLUIDOS : pedido.cliente.nome}</span>
        <span className="font-semibold tabular-nums">{formatarCentavos(pedido.total)}</span>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-3 text-sm text-texto-suave">
        <span>{pagamentoParaLer(pedido.pagamento).forma}</span>
        {pedido.canceladoEm !== null && <span className="tabular-nums">Cancelado às {horaNaLoja(pedido.canceladoEm)}</span>}
      </p>
    </li>
  );
}

/**
 * "Cancelados automaticamente" (RF38, R3-6 (a): só os de hoje): o botão com a quantidade abre um
 * modal com os pedidos que a loja não confirmou a tempo e o servidor cancelou (RF37).
 */
export function CanceladosAutomaticamente(props: {
  readonly estado: EstadoRecurso<ListaCanceladosAutomaticamente>;
  readonly aoTentarDeNovo: () => void;
}) {
  return (
    <ListaDoDia
      {...props}
      titulo="Cancelados automaticamente"
      textos={TEXTOS}
      quantidade={(lista) => lista.pedidos.length}
      linhas={(lista) => lista.pedidos.map((pedido) => <LinhaDeCancelado key={pedido.id} pedido={pedido} />)}
    />
  );
}
