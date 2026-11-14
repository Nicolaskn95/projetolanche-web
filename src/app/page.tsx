import { LinkBotao } from '@/componentes/base/link-botao';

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
      <div className="flex flex-col gap-3 sm:flex-row">
        <LinkBotao href="/painel/cadastro">Criar a conta da loja</LinkBotao>
        <LinkBotao href="/painel/entrar" variante="secundario">
          Entrar
        </LinkBotao>
      </div>
    </main>
  );
}
