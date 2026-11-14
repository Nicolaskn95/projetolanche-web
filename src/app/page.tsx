import Link from 'next/link';

export default function PaginaInicial() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-6 py-16 md:px-8">
      <h1 className="font-titulo text-4xl leading-tight font-bold tracking-tight text-balance md:text-6xl">
        Seu cardápio num link, seus pedidos num painel só.
      </h1>
      <p className="max-w-prose text-lg leading-relaxed text-texto-suave">
        O cliente pede pelo celular e você acompanha cada pedido da cozinha, sem copiar nada do
        WhatsApp.
      </p>
      <div>
        <Link
          href="/painel"
          className="inline-flex min-h-12 items-center rounded-full bg-texto px-6 text-base font-semibold text-fundo transition-opacity hover:opacity-85 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto"
        >
          Acessar o painel
        </Link>
      </div>
    </main>
  );
}
