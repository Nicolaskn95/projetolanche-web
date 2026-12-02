import { LinkBotao } from '@/componentes/base/link-botao';

const INCLUSOS = [
  '7 dias de teste grátis para configurar e testar na loja',
  'Cardápio digital com link próprio e visual da sua marca',
  'Painel Kanban de pedidos e avisos automáticos pelo WhatsApp',
  'PIX direto na conta conectada da loja, sem comissão por pedido',
] as const;

/** Seção de plano único com valor de inauguração e mensalidade regular. */
export function SecaoPlanos() {
  return (
    <section id="planos" className="border-t border-site-cinza-borda bg-site-cinza-claro/40 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-bold tracking-wide text-site-coral uppercase">
            Preço transparente
          </p>
          <h2 className="font-titulo text-2xl font-bold text-site-texto sm:text-4xl">Planos</h2>
          <p className="text-base text-site-texto-suave">
            Mensalidade fixa por loja, sem taxa por pedido vendido.
          </p>
        </div>

        <div className="mt-10 max-w-xl rounded-3xl border border-site-cobalto bg-site-superficie p-8 shadow-sm">
          <span className="inline-block rounded-full bg-site-pessego px-3.5 py-1 text-xs font-bold text-site-indigo uppercase">
            Preço de inauguração
          </span>

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-titulo text-4xl font-bold text-site-cobalto sm:text-5xl">
              R$ 19,90
            </span>
            <span className="text-base font-medium text-site-texto-suave">
              /mês no lançamento · depois R$ 49,90/mês
            </span>
          </div>

          <ul className="mt-6 space-y-3 text-sm text-site-texto">
            {INCLUSOS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-site-cobalto"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <LinkBotao
              href="/painel/cadastro"
              className="w-full bg-site-cobalto text-white hover:bg-site-eletrico sm:w-auto"
            >
              Criar a conta da loja
            </LinkBotao>
          </div>
        </div>
      </div>
    </section>
  );
}
