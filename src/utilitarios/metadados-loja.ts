import type { Metadata } from 'next';

import type { LojaPublica } from '@/contratos';

/** Frase da prévia de link de toda loja. */
const DESCRICAO_PREVIA = 'Veja o cardápio e faça seu pedido.';

/**
 * Metatags da página da loja e da prévia de link no WhatsApp (RNF15): nome, logo e endereço
 * da loja. `urlSite` é `NEXT_PUBLIC_URL_SITE`, a base das URLs relativas do Open Graph; sem
 * ela a página continua abrindo, e o Next.js usa o próprio endereço como base.
 */
export function metadadosDaLoja(loja: LojaPublica, urlSite: string | undefined): Metadata {
  const imagens = loja.logoUrl ? { images: [{ url: loja.logoUrl, alt: `Logo de ${loja.nome}` }] } : {};
  // Só o favicon da aba: sem logo não define nada e vale o do PagMenu; apple-icon e manifest seguem os dele.
  const icones = loja.logoUrl ? { icons: { icon: loja.logoUrl, apple: '/apple-icon.png' } } : {};
  return {
    title: loja.nome,
    description: DESCRICAO_PREVIA,
    metadataBase: urlSite ? new URL(urlSite) : undefined,
    openGraph: {
      type: 'website',
      title: loja.nome,
      description: DESCRICAO_PREVIA,
      url: `/${loja.slug}`,
      ...imagens,
    },
    ...icones,
  };
}

export const METADADOS_LOJA_INEXISTENTE: Metadata = { title: 'Loja não encontrada' };
