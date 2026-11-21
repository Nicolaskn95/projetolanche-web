'use client';

import Link from 'next/link';
import { useState } from 'react';

import { subtotal } from '@/carrinho/carrinho';
import { useCarrinho } from '@/carrinho/provedor-carrinho';
import { PAGAMENTO_INICIAL, pagamentoEscolhido } from '@/checkout/pagamento';
import { situacaoDoEnvio, type DadosConcluidos } from '@/checkout/pedido';
import { lerRegistroCliente } from '@/checkout/registro-cliente';
import { useEntrega, type Entrega } from '@/checkout/use-entrega';
import { useFinalizarPedido } from '@/checkout/use-finalizar-pedido';
import { Girador } from '@/componentes/base/girador';
import { ESTILO_ACAO_SECUNDARIA_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { ClientePedidoEntrada, EnderecoEntrega, EntregaPedidoEntrada, LojaPublica } from '@/contratos';
import { useHidratado } from '@/ganchos/use-hidratado';
import { SEM_ERROS } from '@/utilitarios/erros-formulario';

import { linhaDoEndereco, OfertaRetirada } from './endereco-delivery';
import { EscolhaEntrega } from './escolha-entrega';
import { EtapaCheckout, ResumoEtapa } from './etapa-checkout';
import { FinalizarPedido } from './finalizar-pedido';
import { IdentificacaoCliente } from './identificacao-cliente';
import { PagamentoPedido } from './pagamento-pedido';
import { ResumoDoPedido } from './resumo-do-pedido';

/**
 * O checkout da loja (`/<slug>/checkout`), pensado para o celular (RNF06): os dados do cliente
 * (RF04), a entrega (RF05, RF16), o pagamento (RF06), o resumo com o total estimado e o envio
 * do pedido (RF20, RF25, RNF10, seção 5.6). O carrinho e os dados lembrados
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
          <ConteudoCheckout loja={loja} />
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

function ConteudoCheckout({ loja }: { readonly loja: LojaPublica }) {
  const { slug } = loja;
  const { itens, remover } = useCarrinho();
  const [registro] = useState(() => lerRegistroCliente(slug));
  const [cliente, setCliente] = useState<ClientePedidoEntrada | null>(null);
  const [entregaConcluida, setEntregaConcluida] = useState<EntregaPedidoEntrada | null>(null);
  const [avisoBairro, setAvisoBairro] = useState<string | null>(null);
  const [pagamento, setPagamento] = useState(PAGAMENTO_INICIAL);
  const [errosPagamento, setErrosPagamento] = useState(SEM_ERROS);
  const entrega = useEntrega(slug, registro.enderecos);
  const envio = useFinalizarPedido(slug, (mensagem) => {
    setAvisoBairro(mensagem);
    setEntregaConcluida(null);
  });

  if (envio.criado) {
    return (
      <p role="status" className="flex items-center gap-2 text-texto-suave">
        <Girador />
        Pedido enviado. Abrindo o acompanhamento…
      </p>
    );
  }
  if (itens.length === 0) {
    return <CarrinhoVazio slug={slug} />;
  }

  function aoFinalizar(dados: DadosConcluidos) {
    const resultado = pagamentoEscolhido(pagamento);
    setErrosPagamento(resultado.sucesso ? SEM_ERROS : resultado.erros);
    if (resultado.sucesso) {
      void envio.finalizar(dados, resultado.pagamento);
    }
  }

  const situacao = situacaoDoEnvio({ loja, tipo: entrega.estado.tipo, subtotal: subtotal(itens), cliente, entrega: entregaConcluida });
  return (
    <>
      <EtapaCheckout numero={1} titulo="Seus dados">
        <IdentificacaoCliente registro={registro} aoMudar={setCliente} />
      </EtapaCheckout>
      <EtapaCheckout numero={2} titulo="Entrega">
        <PassoEntrega
          cliente={cliente}
          entrega={entrega}
          enderecos={registro.enderecos}
          concluida={entregaConcluida}
          avisoBairro={avisoBairro}
          aoConcluir={(concluida) => {
            setAvisoBairro(null);
            setEntregaConcluida(concluida);
          }}
        />
      </EtapaCheckout>
      <EtapaCheckout numero={3} titulo="Pagamento">
        {entregaConcluida === null ? (
          <p className="text-texto-suave">Conclua a entrega para escolher o pagamento.</p>
        ) : (
          <PagamentoPedido
            estado={pagamento}
            aoMudar={setPagamento}
            erroForma={errosPagamento.campos.forma}
            erroTroco={errosPagamento.campos.trocoPara === undefined ? envio.erros.troco : errosPagamento.campos.trocoPara}
          />
        )}
      </EtapaCheckout>
      <ResumoDoPedido itens={itens} entrega={entrega.estado} avisos={envio.erros.linhas} aoRemover={remover} />
      <FinalizarPedido situacao={situacao} loja={loja} enviando={envio.enviando} erros={envio.erros} aoFinalizar={aoFinalizar} />
    </>
  );
}

function CarrinhoVazio({ slug }: { readonly slug: string }) {
  return (
    <section className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-borda px-6 py-10">
      <p className="text-texto-suave">Seu carrinho está vazio. Escolha um produto no cardápio para fechar o pedido.</p>
      <Link href={`/${slug}`} className={ESTILO_ACAO_SECUNDARIA_LOJA}>
        Voltar ao cardápio
      </Link>
    </section>
  );
}

interface PropriedadesPassoEntrega {
  readonly cliente: ClientePedidoEntrada | null;
  readonly entrega: Entrega;
  readonly enderecos: readonly EnderecoEntrega[];
  readonly concluida: EntregaPedidoEntrada | null;
  /** A recusa do servidor ao bairro (BAIRRO_NAO_ATENDIDO), com a oferta de Retirada (RF20). */
  readonly avisoBairro: string | null;
  readonly aoConcluir: (entrega: EntregaPedidoEntrada | null) => void;
}

function PassoEntrega({ cliente, entrega, enderecos, concluida, avisoBairro, aoConcluir }: PropriedadesPassoEntrega) {
  if (cliente === null) {
    return <p className="text-texto-suave">Preencha seus dados para escolher a entrega.</p>;
  }
  if (concluida !== null) {
    return <ResumoEtapa {...textosDaEntrega(concluida)} rotuloAlterar="Alterar a entrega" aoAlterar={() => aoConcluir(null)} />;
  }
  return (
    <>
      {avisoBairro !== null && entrega.estado.tipo === 'delivery' && (
        <OfertaRetirada papel="alert" aoRetirar={() => entrega.escolherTipo('retirada')}>
          {avisoBairro}
        </OfertaRetirada>
      )}
      <EscolhaEntrega entrega={entrega} enderecos={enderecos} aoConcluir={aoConcluir} />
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
