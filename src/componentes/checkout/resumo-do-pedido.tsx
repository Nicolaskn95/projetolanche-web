import { useId } from 'react';

import { subtotal, totalDaLinha, type LinhaCarrinho } from '@/carrinho/carrinho';
import { totalEstimado } from '@/checkout/cupom';
import type { useCupom } from '@/checkout/use-cupom';
import { FOCO_LOJA } from '@/componentes/cardapio/estilos-loja';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { textoDaTaxa } from '@/utilitarios/taxa-entrega';

import { CampoCupom } from './campo-cupom';

interface PropriedadesResumo {
  readonly itens: readonly LinhaCarrinho[];
  /** A entrega escolhida é o Delivery: só nele há taxa. */
  readonly delivery: boolean;
  /** A taxa que o servidor devolveu (CEP ou faixa do raio), ou `null` enquanto ele não disse (RF05, RF11). */
  readonly taxa: number | null;
  /** O que mudou em cada linha, pelo `idLinha`, quando o servidor recusou o carrinho (seção 5.6). */
  readonly avisos: Readonly<Record<string, string>>;
  /** A taxa mudou desde que o cliente a viu (TAXA_ENTREGA_ALTERADA, p23): a mensagem do servidor, junto do total. */
  readonly avisoTaxa: string | undefined;
  readonly aoRemover: (idLinha: string) => void;
  /** O cupom de desconto (RF18): o campo e a linha do desconto. */
  readonly cupom: ReturnType<typeof useCupom>;
}

/**
 * O resumo do pedido, como uma comanda (seção 5.2): itens, subtotal, taxa e total. É estimativa;
 * o valor oficial é o do servidor. A taxa só aparece no Delivery, e é a que o servidor devolveu
 * (RF05, RF11): trocar para a Retirada a tira do total. A linha que mudou no cardápio mostra o
 * que mudou e o botão para tirá-la do carrinho. Com cupom aplicado, o desconto é o que o servidor
 * validou e o total é subtotal − desconto + taxa (seção 5.2).
 */
export function ResumoDoPedido({ itens, delivery, taxa, avisos, avisoTaxa, aoRemover, cupom }: PropriedadesResumo) {
  const id = useId();
  const valorSubtotal = subtotal(itens);
  const desconto = cupom.aplicado === null ? 0 : cupom.aplicado.desconto;
  return (
    <div className="drop-shadow-sm">
      <section aria-labelledby={id} className="borda-comanda flex flex-col gap-4 rounded-t-2xl bg-superficie px-5 pt-5">
        <h2 id={id} className="font-titulo text-xl font-extrabold tracking-tight">
          Resumo do pedido
        </h2>
        <ul className="flex flex-col gap-3">
          {itens.map((linha) => (
            <LinhaDoResumo key={linha.idLinha} linha={linha} aviso={avisos[linha.idLinha]} aoRemover={aoRemover} />
          ))}
        </ul>
        <CampoCupom cupom={cupom} />
        <dl className="flex flex-col gap-2 border-t-2 border-dashed border-borda pt-4">
          <LinhaValor rotulo="Subtotal" valor={formatarCentavos(valorSubtotal)} />
          {cupom.aplicado !== null && <LinhaValor rotulo="Desconto" valor={`−${formatarCentavos(desconto)}`} />}
          {delivery && (
            <LinhaValor rotulo="Taxa de entrega" valor={taxa === null ? 'A calcular' : textoDaTaxa(taxa)} />
          )}
          <div className="mt-1 flex items-baseline justify-between gap-4">
            <dt id={`${id}-total`} className="font-titulo text-lg font-extrabold">
              Total
            </dt>{' '}
            <dd>
              <output aria-labelledby={`${id}-total`} className="font-titulo text-2xl font-extrabold tabular-nums">
                {formatarCentavos(totalEstimado({ subtotal: valorSubtotal, desconto, taxa }))}
              </output>
            </dd>
          </div>
        </dl>
        {avisoTaxa !== undefined && (
          <p role="alert" className="rounded-xl border border-alerta/40 bg-alerta-fundo px-3 py-2 text-sm font-medium leading-relaxed text-alerta">
            {avisoTaxa}
          </p>
        )}
        <p className="text-sm text-texto-suave">Estimativa. O valor final é confirmado pela loja ao finalizar o pedido.</p>
      </section>
    </div>
  );
}

interface PropriedadesLinha {
  readonly linha: LinhaCarrinho;
  readonly aviso: string | undefined;
  readonly aoRemover: (idLinha: string) => void;
}

function LinhaDoResumo({ linha, aviso, aoRemover }: PropriedadesLinha) {
  const nome = `${linha.quantidade}× ${linha.nomeProduto}`;
  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-4">
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">{nome}</span>
          <span className="text-sm text-texto-suave empty:hidden">{linha.opcoesEscolhidas.join(', ')}</span>
        </span>{' '}
        <span className="tabular-nums">{formatarCentavos(totalDaLinha(linha))}</span>
      </div>
      {aviso !== undefined && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-erro/40 bg-erro-fundo py-2 pr-2 pl-3 text-sm text-erro">
          <p className="font-medium">{aviso}</p>
          <button
            type="button"
            aria-label={`Remover ${nome}`}
            onClick={() => aoRemover(linha.idLinha)}
            className={`min-h-11 shrink-0 rounded-full px-4 font-semibold underline decoration-2 underline-offset-4 hover:bg-erro/10 ${FOCO_LOJA}`}
          >
            Remover
          </button>
        </div>
      )}
    </li>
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
