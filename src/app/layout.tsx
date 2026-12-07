import type { Metadata, Viewport } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'Cardápio digital',
  description: 'Cardápio digital e painel de pedidos para lanchonetes de bairro.',
  // O favicon fica em `public/` (não em `src/app/`) para a loja poder trocá-lo pela logo dela.
  icons: { icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }], apple: '/apple-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
