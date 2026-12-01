const RECURSOS = [
  {
    titulo: 'Cardápio com fotos e esgotados',
    descricao:
      'Organize categorias, fotos dos lanches, adicionais e marque o que acabou em um toque.',
  },
  {
    titulo: 'Visual com a marca da loja',
    descricao:
      'Configure logotipo, cor principal e link próprio com o nome da sua lanchonete.',
  },
  {
    titulo: 'Cupons de desconto',
    descricao:
      'Crie cupons com valor fixo ou percentual e limite de uso para promoções da loja.',
  },
  {
    titulo: 'Clientes e faturamento do mês',
    descricao:
      'Consulte o faturamento do mês, os pedidos recentes e a lista de clientes da loja.',
  },
  {
    titulo: 'Taxas por bairro e entregadores',
    descricao:
      'Defina a taxa fixa de entrega por bairro e cadastre os entregadores para cada saída.',
  },
  {
    titulo: 'Horário, pausa e pedido mínimo',
    descricao:
      'Defina dias e horários de funcionamento, valor mínimo e pause pedidos quando a chapa lotar.',
  },
] as const;

/** Seção de funcionalidades reais disponíveis para o lojista no PagMenu. */
export function SecaoRecursos() {
  return (
    <section id="recursos" className="border-y border-site-cinza-borda bg-site-cinza-claro/40 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-bold tracking-wide text-site-cobalto uppercase">
            Feito para o balcão
          </p>
          <h2 className="font-titulo text-2xl font-bold text-site-texto sm:text-4xl">
            O que a loja ganha
          </h2>
          {/* TEXTO PROVISÓRIO */}
          <p className="text-base text-site-texto-suave">
            Recursos pensados para lanchonetes de bairro venderem direto, sem complicação.
          </p>
        </div>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {RECURSOS.map((recurso) => (
            <li
              key={recurso.titulo}
              className="rounded-2xl border border-site-cinza-borda bg-site-superficie p-6"
            >
              <span
                aria-hidden="true"
                className="mb-4 inline-block h-2 w-8 rounded-full bg-site-coral"
              />
              <h3 className="font-titulo text-lg font-bold text-site-texto">{recurso.titulo}</h3>
              {/* TEXTO PROVISÓRIO */}
              <p className="mt-2 text-sm leading-relaxed text-site-texto-suave">
                {recurso.descricao}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
