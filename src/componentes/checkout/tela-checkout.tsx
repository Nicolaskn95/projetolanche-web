'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ComponentProps } from 'react';

import { subtotal } from '@/carrinho/carrinho';
import { useCarrinho } from '@/carrinho/provedor-carrinho';
import { cupomDoPedido } from '@/checkout/cupom';
import { pagamentoEscolhido } from '@/checkout/pagamento';
import { entregaVigente, estadoNoModo } from '@/checkout/entrega';
import { situacaoDoEnvio, type DadosConcluidos } from '@/checkout/pedido';
import { lerRegistroCliente } from '@/checkout/registro-cliente';
import { useEntrega, type Entrega } from '@/checkout/use-entrega';
import { useFinalizarPedido } from '@/checkout/use-finalizar-pedido';
import { useCupom } from '@/checkout/use-cupom';
import { usePagamento } from '@/checkout/use-pagamento';
import { Girador } from '@/componentes/base/girador';
import { CabecalhoComVolta } from '@/componentes/cardapio/cabecalho-com-volta';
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
      <CabecalhoComVolta slug={loja.slug} titulo="Fechar pedido" nomeLoja={loja.nome} />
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
  const router = useRouter();
  const [entregaConcluida, setEntregaConcluida] = useState<EntregaPedidoEntrada | null>(null);
  const [avisoBairro, setAvisoBairro] = useState<string | null>(null);
  const [modoMudou, setModoMudou] = useState(false);
  const { pagamento, setPagamento, pixRecusado, recusarPix } = usePagamento();
  const [errosPagamento, setErrosPagamento] = useState(SEM_ERROS);
  const [tentativas, setTentativas] = useState<object>({});
  const entrega = useEntrega(slug, registro.enderecos, () => {
    router.refresh();
    aoModoMudar();
  });
  const estadoEntrega = estadoNoModo(entrega.estado, loja.modoEntrega);
  const entregaVisivel = { ...entrega, estado: estadoEntrega };
  const concluida = entregaVigente(entregaConcluida, entrega.estado, loja.modoEntrega);
  const valorSubtotal = subtotal(itens);
  const cupom = useCupom(slug, valorSubtotal, cliente === null ? null : cliente.whatsapp);
  function aoModoMudar() {
    setModoMudou(true);
    setEntregaConcluida(null);
  }
  const envio = useFinalizarPedido(slug, {
    aoTaxaAlterada: entrega.recarregarTaxa,
    aoModoEntregaDiferente: aoModoMudar,
    aoCupomInvalido: cupom.descartar,
    aoBairroNaoAtendido: (mensagem) => {
      setAvisoBairro(mensagem);
      setEntregaConcluida(null);
    },
    aoPixIndisponivel: recusarPix,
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
    const resultado = pagamentoEscolhido(pagamento, loja.pixExigeCpf);
    setTentativas({});
    setErrosPagamento(resultado.sucesso ? SEM_ERROS : resultado.erros);
    if (resultado.sucesso) {
      void envio.finalizar(dados, resultado.pagamento, cupomDoPedido(cupom.aplicado));
    }
  }

  const situacao = situacaoDoEnvio({ loja, tipo: estadoEntrega.tipo, subtotal: valorSubtotal, cliente, entrega: concluida, cupomConferindo: cupom.conferindo });
  return (
    <>
      <EtapaCheckout numero={1} titulo="Seus dados">
        <IdentificacaoCliente registro={registro} aoMudar={setCliente} />
      </EtapaCheckout>
      <EtapaCheckout numero={2} titulo="Entrega">
        <PassoEntrega
          cliente={cliente}
          entrega={entregaVisivel}
          modoEntrega={loja.modoEntrega}
          enderecos={registro.enderecos}
          concluida={concluida}
          avisoBairro={avisoBairro}
          modoMudou={modoMudou}
          aoConcluir={(nova) => {
            setAvisoBairro(null);
            setModoMudou(false);
            setEntregaConcluida(nova);
          }}
        />
      </EtapaCheckout>
      <EtapaCheckout numero={3} titulo="Pagamento">
        <PassoPagamento
          liberado={concluida !== null}
          estado={pagamento}
          aoMudar={setPagamento}
          pixDisponivel={loja.pixDisponivel && !pixRecusado}
          erroForma={errosPagamento.campos.forma}
          avisoPix={envio.erros.pagamento}
          erroTroco={errosPagamento.campos.trocoPara === undefined ? envio.erros.troco : errosPagamento.campos.trocoPara}
          pixExigeCpf={loja.pixExigeCpf}
          erroCpf={errosPagamento.campos.cpf === undefined ? envio.erros.cpf : errosPagamento.campos.cpf}
          tentativas={tentativas}
        />
      </EtapaCheckout>
      <ResumoDoPedido itens={itens} entrega={estadoEntrega} avisos={envio.erros.linhas} avisoTaxa={envio.erros.taxa} aoRemover={remover} cupom={cupom} />
      <FinalizarPedido slug={slug} situacao={situacao} loja={loja} enviando={envio.enviando} erros={envio.erros} aoFinalizar={aoFinalizar} />
    </>
  );
}

type PropriedadesPassoPagamento = ComponentProps<typeof PagamentoPedido> & { readonly liberado: boolean };

function PassoPagamento({ liberado, ...propriedades }: PropriedadesPassoPagamento) {
  if (!liberado) {
    return <p className="text-texto-suave">Conclua a entrega para escolher o pagamento.</p>;
  }
  return <PagamentoPedido {...propriedades} />;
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

const AVISO_MODO_ENTREGA_MUDOU = 'A forma de calcular a entrega desta loja mudou. Confira o endereço e a taxa.';

interface PropriedadesPassoEntrega {
  readonly cliente: ClientePedidoEntrada | null;
  readonly entrega: Entrega;
  readonly modoEntrega: LojaPublica['modoEntrega'];
  readonly enderecos: readonly EnderecoEntrega[];
  readonly concluida: EntregaPedidoEntrada | null;
  /** A recusa do servidor ao bairro (BAIRRO_NAO_ATENDIDO), com a oferta de Retirada (RF20). */
  readonly avisoBairro: string | null;
  /** A loja trocou o modo de calcular a entrega com a tela aberta (MODO_ENTREGA_DIFERENTE, S6-14). */
  readonly modoMudou: boolean;
  readonly aoConcluir: (entrega: EntregaPedidoEntrada | null) => void;
}

function PassoEntrega({ cliente, entrega, modoEntrega, enderecos, concluida, avisoBairro, modoMudou, aoConcluir }: PropriedadesPassoEntrega) {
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
      {modoMudou && (
        <p role="alert" className="rounded-2xl border border-alerta/40 bg-alerta-fundo px-4 py-3 text-sm leading-relaxed text-alerta">
          {AVISO_MODO_ENTREGA_MUDOU}
        </p>
      )}
      <EscolhaEntrega entrega={entrega} modoEntrega={modoEntrega} enderecos={enderecos} aoConcluir={aoConcluir} />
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
