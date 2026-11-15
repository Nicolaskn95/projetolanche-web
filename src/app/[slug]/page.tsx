import { notFound } from 'next/navigation';

import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';

import { buscarCardapioDaLoja } from './cardapio-da-requisicao';

/**
 * Cardápio público da loja do slug (RF01). Slug sem loja chama `notFound()` antes de qualquer
 * envio da resposta, e o status sai 404 (seção 3.6): por isso não há `loading.tsx` nesta pasta
 * nem `<Suspense>` acima daqui.
 */
export default async function PaginaLoja({ params }: Pick<PageProps<'/[slug]'>, 'params'>) {
  const cardapio = await buscarCardapioDaLoja((await params).slug);
  if (!cardapio) {
    notFound();
  }
  return <CardapioDaLoja cardapio={cardapio} />;
}
