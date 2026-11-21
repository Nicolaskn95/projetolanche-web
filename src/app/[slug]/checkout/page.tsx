import { notFound } from 'next/navigation';

import { TelaCheckout } from '@/componentes/checkout/tela-checkout';

import { buscarCardapioDaLoja } from '../cardapio-da-requisicao';

/**
 * Checkout da loja do slug (RF04, RF05, RF16). Usa a mesma busca do layout, uma por requisição
 * (seção 3.7). Slug sem loja responde 404 antes de qualquer envio, como o cardápio (seção 3.6).
 */
export default async function PaginaCheckout({ params }: Pick<PageProps<'/[slug]/checkout'>, 'params'>) {
  const cardapio = await buscarCardapioDaLoja((await params).slug);
  if (!cardapio) {
    notFound();
  }
  return <TelaCheckout loja={cardapio.loja} />;
}
