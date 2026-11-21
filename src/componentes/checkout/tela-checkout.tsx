'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useCarrinho } from '@/carrinho/provedor-carrinho';
import { lerRegistroCliente } from '@/checkout/registro-cliente';
import { useEntrega } from '@/checkout/use-entrega';
import { Girador } from '@/componentes/base/girador';
import { ESTILO_ACAO_SECUNDARIA_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { ClientePedidoEntrada, EntregaPedidoEntrada, LojaPublica } from '@/contratos';
import { useHidratado } from '@/ganchos/use-hidratado';

import { linhaDoEndereco } from './endereco-delivery';
import { EscolhaEntrega } from './escolha-entrega';
import { EtapaCheckout, ResumoEtapa } from './etapa-checkout';
import { IdentificacaoCliente } from './identificacao-cliente';
import { ResumoDoPedido } from './resumo-do-pedido';

/**
 * O checkout da loja (`/<slug>/checkout`), pensado para o celular (RNF06): os dados do cliente
 * (RF04), a entrega (RF05, RF16) e o resumo com o total estimado. O carrinho e os dados lembrados
 * estão no aparelho: no HTML do servidor a tela só diz que está carregando.
 */
export function TelaCheckout({ loja }: { readonly loja: LojaPublica }) {
  const hidratado = useHidratado();
  return (
    <>
      <header className="borda-toldo bg-principal text-principal-contraste">
        <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 pt-5 pb-4">
          <Link
            href={`/${loja.slug}`}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-principal-contraste/15 pr-4 pl-3 text-sm font-semibold hover:bg-principal-contraste/25 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-principal-contraste"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-current">
              <path d="M12.7 4.3a1 1 0 0 1 0 1.4L8.4 10l4.3 4.3a1 1 0 0 1-1.4 1.4l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 0Z" />
            </svg>
            Cardápio
          </Link>
          <div className="flex min-w-0 flex-col">
            <h1 className="font-titulo text-2xl leading-tight font-extrabold tracking-tight">Fechar pedido</h1>
            <p className="truncate text-sm opacity-90">{loja.nome}</p>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 pt-8 pb-16">
        {hidratado ? (
          <ConteudoCheckout slug={loja.slug} />
        ) : (
          <p role="status" className="flex items-center gap-2 text-texto-suave">
            <Girador />
            Carregando seu pedido…
          </p>
        )}
      </main>
    </>
  );
}

function ConteudoCheckout({ slug }: { readonly slug: string }) {
  const { itens } = useCarrinho();
  const [registro] = useState(() => lerRegistroCliente(slug));
  const [cliente, setCliente] = useState<ClientePedidoEntrada | null>(null);
  const [entregaConcluida, setEntregaConcluida] = useState<EntregaPedidoEntrada | null>(null);
  const entrega = useEntrega(slug, registro.enderecos);

  if (itens.length === 0) {
    return (
      <section className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-borda px-6 py-10">
        <p className="text-texto-suave">Seu carrinho está vazio. Escolha um produto no cardápio para fechar o pedido.</p>
        <Link href={`/${slug}`} className={ESTILO_ACAO_SECUNDARIA_LOJA}>
          Voltar ao cardápio
        </Link>
      </section>
    );
  }

  return (
    <>
      <EtapaCheckout numero={1} titulo="Seus dados">
        <IdentificacaoCliente registro={registro} aoMudar={setCliente} />
      </EtapaCheckout>
      <EtapaCheckout numero={2} titulo="Entrega">
        {cliente === null ? (
          <p className="text-texto-suave">Preencha seus dados para escolher a entrega.</p>
        ) : entregaConcluida === null ? (
          <EscolhaEntrega entrega={entrega} enderecos={registro.enderecos} aoConcluir={setEntregaConcluida} />
        ) : (
          <ResumoEtapa {...textosDaEntrega(entregaConcluida)} rotuloAlterar="Alterar a entrega" aoAlterar={() => setEntregaConcluida(null)} />
        )}
      </EtapaCheckout>
      <ResumoDoPedido itens={itens} entrega={entrega.estado} />
    </>
  );
}

/** A entrega concluída em duas linhas, para o resumo do passo. */
function textosDaEntrega(entrega: EntregaPedidoEntrada): { readonly titulo: string; readonly detalhe: string } {
  if (entrega.tipo === 'retirada') {
    return { titulo: 'Retirada no local', detalhe: 'Você retira o pedido na loja.' };
  }
  const { endereco } = entrega;
  return { titulo: linhaDoEndereco(endereco), detalhe: `${endereco.bairro}, ${endereco.cidade}` };
}
