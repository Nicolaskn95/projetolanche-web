import { LinkBotao } from '@/componentes/base/link-botao';

import { SimuladorCardapio } from './simulador-cardapio';

/** Seção principal (topo) com proposta de valor, ações e simulador ao vivo do cardápio. */
export function SecaoTopo() {
  return (
    <section id="topo" className="relative overflow-hidden bg-site-indigo text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
        <div className="space-y-6 lg:col-span-5">
          <p className="inline-flex items-center gap-2 rounded-full bg-site-pessego px-3.5 py-1 text-xs font-bold tracking-wide text-site-indigo uppercase">
            Cardápio digital para lanchonetes
          </p>

          <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
            Seu cardápio digital no link da loja, pedidos organizados na cozinha.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            O cliente monta o pedido pelo celular e paga na hora ou na entrega. Você acompanha tudo
            no painel Kanban e avisa cada etapa pelo WhatsApp, sem copiar mensagens.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <LinkBotao
              href="/painel/cadastro"
              className="bg-site-cobalto text-white hover:bg-site-eletrico"
            >
              Criar a conta da loja
            </LinkBotao>
            <LinkBotao
              href="/painel/entrar"
              variante="secundario"
              className="border-white/30 bg-transparent text-white hover:border-site-pessego hover:bg-white/10"
            >
              Entrar
            </LinkBotao>
          </div>
        </div>

        <div className="lg:col-span-7">
          <SimuladorCardapio />
        </div>
      </div>
    </section>
  );
}
