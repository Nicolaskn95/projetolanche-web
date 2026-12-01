import { LinkBotao } from '@/componentes/base/link-botao';

/** Seção com atalho para um cardápio de exemplo e convite para cadastro da loja. */
export function SecaoDemonstracao() {
  return (
    <section id="demonstracao" className="bg-site-fundo py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-8 rounded-3xl border border-site-cinza-borda bg-site-superficie p-8 md:flex-row md:items-center md:p-12">
          <div className="max-w-xl space-y-3">
            <span className="inline-block rounded-full bg-site-pessego px-3 py-1 text-xs font-bold text-site-indigo uppercase">
              Demonstração
            </span>
            <h2 className="font-titulo text-2xl font-bold text-site-texto sm:text-3xl">
              Exemplo de cardápio
            </h2>
            {/* TEXTO PROVISÓRIO */}
            <p className="text-base leading-relaxed text-site-texto-suave">
              Veja na prática como o cliente navega pelas categorias, monta o lanche e finaliza o
              pedido pelo celular.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {/* TEXTO PROVISÓRIO: substituir slug quando a loja de demonstração existir */}
            <LinkBotao
              href="/lanchonete-exemplo"
              variante="secundario"
              className="border-site-cinza-borda bg-site-fundo text-site-texto hover:border-site-cobalto hover:bg-site-cinza-claro/40"
            >
              Ver cardápio de exemplo
            </LinkBotao>
            <LinkBotao
              href="/painel/cadastro"
              className="bg-site-cobalto text-white hover:bg-site-eletrico"
            >
              Criar a conta da loja
            </LinkBotao>
          </div>
        </div>
      </div>
    </section>
  );
}
