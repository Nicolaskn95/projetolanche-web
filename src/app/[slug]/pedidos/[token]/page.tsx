import { notFound } from 'next/navigation';

import { TelaAcompanhamento } from '@/componentes/acompanhamento/tela-acompanhamento';

import { buscarCardapioDaLoja } from '../../cardapio-da-requisicao';
import { buscarPedidoDoToken } from './pedido-da-requisicao';

/**
 * Acompanhamento do pedido (RF17, RF19). A primeira leitura é no servidor, sem cache; a loja vem
 * da mesma busca do layout, uma por requisição (seção 3.7). Slug sem loja ou token sem pedido
 * respondem 404 antes de qualquer envio (seção 3.6).
 */
export default async function PaginaAcompanhamento({ params }: Pick<PageProps<'/[slug]/pedidos/[token]'>, 'params'>) {
  const { slug, token } = await params;
  const cardapio = await buscarCardapioDaLoja(slug);
  const pedido = cardapio && (await buscarPedidoDoToken(slug, token));
  if (!cardapio || !pedido) {
    notFound();
  }
  return <TelaAcompanhamento loja={cardapio.loja} pedidoInicial={pedido} />;
}
