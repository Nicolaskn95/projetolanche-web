import type { Metadata } from 'next';

import { ProvedorCarrinho } from '@/carrinho/provedor-carrinho';
import { regraCssTema } from '@/tema/contraste';
import { METADADOS_LOJA_INEXISTENTE, metadadosDaLoja } from '@/utilitarios/metadados-loja';

import { buscarCardapioDaLoja } from './cardapio-da-requisicao';

type Propriedades = Pick<LayoutProps<'/[slug]'>, 'params'>;

/** Título e prévia de link da loja (RNF15), com base em `NEXT_PUBLIC_URL_SITE`. */
export async function generateMetadata({ params }: Propriedades): Promise<Metadata> {
  const cardapio = await buscarCardapioDaLoja((await params).slug);
  if (!cardapio) {
    return METADADOS_LOJA_INEXISTENTE;
  }
  return metadadosDaLoja(cardapio.loja, process.env.NEXT_PUBLIC_URL_SITE);
}

/**
 * Tema da loja (RNF07, RF12): a cor dela vai para as variáveis do `:root` já no HTML do
 * servidor. Sem loja, o conteúdo (a página de loja inexistente) fica no tema padrão.
 * A busca é a mesma da página, feita uma vez por requisição. O carrinho da loja (RF03) fica
 * aqui para valer no cardápio e no checkout.
 */
export default async function LayoutLoja({
  params,
  children,
}: Propriedades & { readonly children: React.ReactNode }) {
  const { slug } = await params;
  const cardapio = await buscarCardapioDaLoja(slug);
  return (
    <>
      {cardapio && <style>{regraCssTema(cardapio.loja.corPrincipal)}</style>}
      <ProvedorCarrinho key={slug} slug={slug}>
        {children}
      </ProvedorCarrinho>
    </>
  );
}
