'use client';

import { useSessaoLojista } from './casca-painel';
import { FaturamentoDoMes } from './faturamento/faturamento-mes';

/** Início do painel: a saudação, a loja da sessão e o faturamento do mês (RF13). */
export function InicioPainel() {
  const { usuario, loja } = useSessaoLojista();
  return (
    <div className="flex flex-col gap-10">
      <section className="flex max-w-2xl flex-col gap-3">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
          Olá, {usuario.nome}
        </h1>
        <p className="text-lg leading-relaxed text-texto-suave">
          Este é o painel da {loja.nome}. É daqui que você vai cuidar do cardápio e dos pedidos.
        </p>
      </section>
      <FaturamentoDoMes />
    </div>
  );
}
