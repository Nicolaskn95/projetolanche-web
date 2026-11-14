import Link from 'next/link';

interface PropriedadesPaginaDeAviso {
  /** Título da página. */
  titulo: string;
  /** Uma frase que explica a situação ao visitante. */
  descricao: string;
}

/**
 * Página simples de título, frase e volta ao início: marca o lugar das áreas que ainda
 * não têm telas (etapa 0) e é a base das páginas de "não encontrado".
 */
export function PaginaDeAviso({ titulo, descricao }: PropriedadesPaginaDeAviso) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6 py-16 md:px-8">
      <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
        {titulo}
      </h1>
      <p className="max-w-prose text-lg leading-relaxed text-texto-suave">{descricao}</p>
      <p>
        <Link
          href="/"
          className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-texto-suave focus-visible:rounded-sm focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto"
        >
          Voltar para o início
        </Link>
      </p>
    </main>
  );
}

/**
 * Cria o componente de uma rota que só mostra um aviso fixo, para que cada `page.tsx` ou
 * `not-found.tsx` desse tipo declare apenas o texto.
 */
export function criarPaginaDeAviso(propriedades: PropriedadesPaginaDeAviso) {
  function Pagina() {
    return <PaginaDeAviso {...propriedades} />;
  }
  return Pagina;
}
