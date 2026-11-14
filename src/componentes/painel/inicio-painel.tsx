'use client';

import { useSessaoLojista } from './casca-painel';

/** Início do painel: por enquanto, a saudação e a loja da sessão. */
export function InicioPainel() {
  const { usuario, loja } = useSessaoLojista();
  return (
    <section className="flex max-w-2xl flex-col gap-3">
      <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
        Olá, {usuario.nome}
      </h1>
      <p className="text-lg leading-relaxed text-texto-suave">
        Este é o painel da {loja.nome}. É daqui que você vai cuidar do cardápio e dos pedidos.
      </p>
    </section>
  );
}
