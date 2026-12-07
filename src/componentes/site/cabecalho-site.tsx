import Link from 'next/link';

import { LinkBotao } from '@/componentes/base/link-botao';
import { LogoPagMenu } from '@/componentes/marca/logo-pagmenu';

const ANCORAS = [
  { href: '#como-funciona', rotulo: 'Como funciona' },
  { href: '#recursos', rotulo: 'O que a loja ganha' },
  { href: '#demonstracao', rotulo: 'Exemplo' },
  { href: '#planos', rotulo: 'Planos' },
] as const;

/** Barra superior do site de apresentação do PagMenu. */
export function CabecalhoSite() {
  return (
    <header className="sticky top-0 z-20 border-b border-site-cinza-borda bg-site-fundo/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="#topo"
          className="rounded-sm focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-site-eletrico"
        >
          <LogoPagMenu variante="horizontal" className="h-8 sm:h-9" />
        </Link>

        <nav aria-label="Navegação principal" className="hidden items-center gap-6 md:flex">
          {ANCORAS.map((ancora) => (
            <Link
              key={ancora.href}
              href={ancora.href}
              className="text-sm font-medium text-site-texto-suave transition hover:text-site-cobalto focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-site-eletrico"
            >
              {ancora.rotulo}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <LinkBotao
            href="/painel/entrar"
            variante="secundario"
            className="min-h-10 border-site-cinza-borda bg-site-superficie px-4 text-sm text-site-texto hover:border-site-cobalto hover:bg-site-cinza-claro/40"
          >
            Entrar
          </LinkBotao>
          <LinkBotao
            href="/painel/cadastro"
            className="min-h-10 bg-site-cobalto px-4 text-sm text-white hover:bg-site-eletrico"
          >
            Criar a conta da loja
          </LinkBotao>
        </div>
      </div>
    </header>
  );
}
