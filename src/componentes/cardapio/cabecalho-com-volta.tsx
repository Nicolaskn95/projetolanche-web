import Link from 'next/link';

interface PropriedadesCabecalho {
  readonly slug: string;
  readonly titulo: string;
  readonly nomeLoja: string;
}

/**
 * Cabeçalho das páginas da loja que não são o cardápio (checkout, acompanhamento): a faixa de
 * toldo na cor da loja (RNF07), a volta ao cardápio e o título da página.
 */
export function CabecalhoComVolta({ slug, titulo, nomeLoja }: PropriedadesCabecalho) {
  return (
    <header className="borda-toldo bg-principal text-principal-contraste">
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 pt-5 pb-4">
        <Link
          href={`/${slug}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-principal-contraste/15 pr-4 pl-3 text-sm font-semibold hover:bg-principal-contraste/25 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-principal-contraste"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-current">
            <path d="M12.7 4.3a1 1 0 0 1 0 1.4L8.4 10l4.3 4.3a1 1 0 0 1-1.4 1.4l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 0Z" />
          </svg>
          Cardápio
        </Link>
        <div className="flex min-w-0 flex-col">
          <h1 className="font-titulo text-2xl leading-tight font-extrabold tracking-tight">{titulo}</h1>
          <p className="truncate text-sm opacity-90">{nomeLoja}</p>
        </div>
      </div>
    </header>
  );
}
