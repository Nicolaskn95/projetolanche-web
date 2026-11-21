import type { Metadata } from 'next';

/**
 * O token na URL é a credencial do pedido (RF17: link único e não adivinhável; RNF08): a página,
 * inclusive a de pedido inexistente, não entra em buscador e não manda a URL no `Referer`. Fica
 * no layout para valer também quando a página chama `notFound()`.
 */
export const metadata: Metadata = {
  title: 'Seu pedido',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function LayoutAcompanhamento({ children }: { readonly children: React.ReactNode }) {
  return children;
}
