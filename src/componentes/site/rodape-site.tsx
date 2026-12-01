import Link from 'next/link';

/** Rodapé institucional da página inicial do PagMenu. */
export function RodapeSite() {
  return (
    <footer className="border-t border-site-cinza-borda bg-site-indigo text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <p className="font-titulo text-xl font-bold">PagMenu</p>
          {/* TEXTO PROVISÓRIO */}
          <p className="max-w-md text-sm text-white/80">
            Cardápio digital e painel de pedidos para lanchonetes de bairro.
          </p>
          {/* TEXTO PROVISÓRIO */}
          <p className="text-xs text-site-pessego">Contato comercial em breve.</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
          <Link
            href="/painel/cadastro"
            className="rounded-full bg-site-cobalto px-5 py-2.5 text-white transition hover:bg-site-eletrico focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-site-pessego"
          >
            Criar a conta da loja
          </Link>
          <Link
            href="/painel/entrar"
            className="rounded-full border border-white/30 px-5 py-2.5 text-white transition hover:border-site-pessego hover:text-site-pessego focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-site-pessego"
          >
            Entrar
          </Link>
        </div>
      </div>
    </footer>
  );
}
