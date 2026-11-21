import { useId } from 'react';

import { subtotal, totalDaLinha, type LinhaCarrinho } from '@/carrinho/carrinho';
import { taxaDaEntrega, type EstadoEntrega } from '@/checkout/entrega';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { textoDaTaxa } from '@/utilitarios/taxa-entrega';

interface PropriedadesResumo {
  readonly itens: readonly LinhaCarrinho[];
  readonly entrega: EstadoEntrega;
}

/**
 * O resumo do pedido, como uma comanda (seção 5.2): itens, subtotal, taxa e total. É estimativa;
 * o valor oficial é o do servidor. A taxa só aparece no Delivery, e é a que o servidor devolveu
 * (RF05, RF11): trocar para a Retirada a tira do total.
 */
export function ResumoDoPedido({ itens, entrega }: PropriedadesResumo) {
  const id = useId();
  const valorSubtotal = subtotal(itens);
  const taxa = taxaDaEntrega(entrega);
  return (
    <div className="drop-shadow-sm">
      <section aria-labelledby={id} className="borda-comanda flex flex-col gap-4 rounded-t-2xl bg-superficie px-5 pt-5">
        <h2 id={id} className="font-titulo text-xl font-extrabold tracking-tight">
          Resumo do pedido
        </h2>
        <ul className="flex flex-col gap-3">
          {itens.map((linha) => (
            <li key={linha.idLinha} className="flex items-start justify-between gap-4">
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{`${linha.quantidade}× ${linha.nomeProduto}`}</span>
                <span className="text-sm text-texto-suave empty:hidden">{linha.opcoesEscolhidas.join(', ')}</span>
              </span>{' '}
              <span className="tabular-nums">{formatarCentavos(totalDaLinha(linha))}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2 border-t-2 border-dashed border-borda pt-4">
          <LinhaValor rotulo="Subtotal" valor={formatarCentavos(valorSubtotal)} />
          {entrega.tipo === 'delivery' && (
            <LinhaValor rotulo="Taxa de entrega" valor={taxa === null ? 'A calcular' : textoDaTaxa(taxa)} />
          )}
          <div className="mt-1 flex items-baseline justify-between gap-4">
            <dt id={`${id}-total`} className="font-titulo text-lg font-extrabold">
              Total
            </dt>{' '}
            <dd>
              <output aria-labelledby={`${id}-total`} className="font-titulo text-2xl font-extrabold tabular-nums">
                {formatarCentavos(taxa === null ? valorSubtotal : valorSubtotal + taxa)}
              </output>
            </dd>
          </div>
        </dl>
        <p className="text-sm text-texto-suave">Estimativa. O valor final é confirmado pela loja ao finalizar o pedido.</p>
      </section>
    </div>
  );
}

function LinhaValor({ rotulo, valor }: { readonly rotulo: string; readonly valor: string }) {
  const id = useId();
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt id={id}>{rotulo}</dt>{' '}
      <dd>
        <output aria-labelledby={id} className="tabular-nums">
          {valor}
        </output>
      </dd>
    </div>
  );
}
