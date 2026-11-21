import { useId } from 'react';

import type { ItemPedido, PedidoPublico } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';

/**
 * Os itens do pedido como a loja os gravou (RF17), com opções e observação, e o total oficial do
 * servidor (seção 5.2), na mesma comanda serrilhada do checkout.
 */
export function ComandaDoPedido({ pedido }: { readonly pedido: PedidoPublico }) {
  const id = useId();
  return (
    <div className="drop-shadow-sm">
      <section aria-labelledby={id} className="borda-comanda flex flex-col gap-4 rounded-t-2xl bg-superficie px-5 pt-5">
        <h2 id={id} className="font-titulo text-xl font-extrabold tracking-tight">
          Itens do pedido
        </h2>
        <ul className="flex flex-col gap-3">
          {pedido.itens.map((item, indice) => (
            <ItemDaComanda key={`${item.produtoId}-${indice}`} item={item} />
          ))}
        </ul>
        <p className="flex items-baseline justify-between gap-4 border-t-2 border-dashed border-borda pt-4">
          <span className="font-titulo text-lg font-extrabold">Total</span>{' '}
          <span className="font-titulo text-2xl font-extrabold tabular-nums">{formatarCentavos(pedido.total)}</span>
        </p>
      </section>
    </div>
  );
}

/** Um item como a loja o gravou: quantidade, nome, opções, observação e o total dele. */
export function ItemDaComanda({ item }: { readonly item: ItemPedido }) {
  return (
    <li className="flex items-start justify-between gap-4">
      <span className="flex min-w-0 flex-col">
        <span className="font-semibold">
          {item.quantidade}× {item.nome}
        </span>
        <span className="text-sm text-texto-suave empty:hidden">{item.opcoes.map((opcao) => opcao.nome).join(', ')}</span>
        {item.observacao !== null && <span className="text-sm text-texto-suave break-words">Obs.: {item.observacao}</span>}
      </span>{' '}
      <span className="tabular-nums">{formatarCentavos(item.total)}</span>
    </li>
  );
}
