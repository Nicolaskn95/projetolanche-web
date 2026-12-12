import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { useCarrinho } from '@/carrinho/provedor-carrinho';
import type { CupomPedidoEntrada, PagamentoPedidoEntrada } from '@/contratos';
import { criarPedido } from '@/servicos/pedidos-publico.servico';

import { errosDoPedido, itensDoPedido, SEM_ERROS_PEDIDO, type DadosConcluidos, type ErrosPedido } from './pedido';
import { gravarRegistroCliente } from './registro-cliente';

/**
 * O envio do pedido (RF03 a RF06, RNF10, seção 5.6). Um envio por vez: `enviando` desabilita
 * "Finalizar" e "Tentar de novo" já no primeiro toque, e o toque duplo não faz uma segunda
 * requisição. A chave é a do carrinho, a mesma em toda
 * tentativa; criado o pedido, o aparelho lembra o cliente (RF04, RF16), o carrinho fica vazio,
 * com chave nova, e a tela vai para o acompanhamento (RF17). `aoBairroNaoAtendido` reabre a
 * entrega com a mensagem do servidor; `aoPixIndisponivel` avisa que o PIX saiu (RF06, RF29);
 * `aoCupomInvalido` tira o cupom e mostra o motivo no campo dele (RF18), e o envio seguinte
 * leva a mesma chave. O pedido leva `cupom` ou `cupom: null`.
 */
interface AvisosDoEnvio {
  readonly aoBairroNaoAtendido: (mensagem: string) => void;
  /** A taxa mudou (TAXA_ENTREGA_ALTERADA, p23): consultar de novo; a mensagem fica junto do total. */
  readonly aoTaxaAlterada: () => void;
  /** A loja trocou o modo de entrega (MODO_ENTREGA_DIFERENTE, S6-14). */
  readonly aoModoEntregaDiferente: () => void;
  readonly aoCupomInvalido: (mensagem: string) => void;
  readonly aoPixIndisponivel: () => void;
}

export function useFinalizarPedido(
  slug: string,
  { aoBairroNaoAtendido, aoTaxaAlterada, aoModoEntregaDiferente, aoCupomInvalido, aoPixIndisponivel }: AvisosDoEnvio,
) {
  const router = useRouter();
  const { itens, chaveIdempotencia, esvaziar } = useCarrinho();
  const [enviando, setEnviando] = useState(false);
  const [criado, setCriado] = useState(false);
  const [erros, setErros] = useState<ErrosPedido>(SEM_ERROS_PEDIDO);

  async function finalizar(dados: DadosConcluidos, pagamento: PagamentoPedidoEntrada, cupom: CupomPedidoEntrada | null) {
    setEnviando(true);
    setErros(SEM_ERROS_PEDIDO);
    const idsEnviados = itens.map((linha) => linha.idLinha);
    try {
      const pedido = await criarPedido(slug, { chaveIdempotencia, itens: itensDoPedido(itens), ...dados, pagamento, cupom });
      gravarRegistroCliente(slug, dados.cliente, dados.entrega);
      setCriado(true);
      router.replace(`/${slug}/pedidos/${pedido.tokenAcompanhamento}`);
      esvaziar();
    } catch (erro) {
      recusado(errosDoPedido(erro, idsEnviados));
    }
  }

  function recusado(novos: ErrosPedido) {
    setEnviando(false);
    setErros(novos);
    if (novos.recarregar) {
      router.refresh();
    }
    if (novos.bairro !== undefined) {
      aoBairroNaoAtendido(novos.bairro);
    }
    if (novos.taxa !== undefined) {
      aoTaxaAlterada();
    }
    if (novos.modoEntrega !== undefined) {
      aoModoEntregaDiferente();
    }
    if (novos.cupom !== undefined) {
      aoCupomInvalido(novos.cupom);
    }
    if (novos.pagamento !== undefined) {
      aoPixIndisponivel();
    }
  }

  return { enviando, criado, erros, finalizar };
}
