import { LinkBotao } from '@/componentes/base/link-botao';

/** Seção principal (topo) com proposta de valor, botões de ação e prévia do fluxo. */
export function SecaoTopo() {
  return (
    <section
      id="topo"
      className="relative overflow-hidden bg-site-indigo text-white"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-12 md:py-20">
        <div className="space-y-6 md:col-span-7">
          {/* TEXTO PROVISÓRIO */}
          <p className="inline-flex items-center gap-2 rounded-full bg-site-pessego px-3.5 py-1 text-xs font-bold tracking-wide text-site-indigo uppercase">
            Cardápio digital para lanchonetes
          </p>

          {/* TEXTO PROVISÓRIO */}
          <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
            Seu cardápio digital no link da loja, pedidos organizados na cozinha.
          </h1>

          {/* TEXTO PROVISÓRIO */}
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

        <div className="md:col-span-5" aria-hidden="true">
          <div className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-xs">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="text-xs font-semibold text-site-pessego">
                pagmenu.com.br/sua-lanchonete
              </span>
              <span className="rounded-full bg-site-coral px-2.5 py-0.5 text-xs font-bold text-white">
                Aberto
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-2xl bg-white p-3.5 text-site-indigo">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Pedido #104 · X-Bacon + Refri</span>
                  <span className="text-site-cobalto">R$ 38,00</span>
                </div>
                <p className="mt-1 text-xs text-site-texto-suave">
                  PIX aprovado · Entrega no bairro Centro
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
                <div className="rounded-xl bg-site-cobalto px-2 py-2.5 text-white">
                  Recebido
                </div>
                <div className="rounded-xl bg-site-pessego px-2 py-2.5 text-site-indigo">
                  Em preparo
                </div>
                <div className="rounded-xl bg-white/15 px-2 py-2.5 text-white">
                  Saiu para entrega
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-site-cobalto/40 p-3 text-xs text-white/90">
                WhatsApp da loja: &ldquo;Seu pedido #104 entrou em preparo!&rdquo;
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
