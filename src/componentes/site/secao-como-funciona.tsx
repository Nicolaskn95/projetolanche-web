const PASSOS = [
  {
    numero: '01',
    titulo: 'Link direto no celular',
    descricao:
      'O cliente abre o link da sua lanchonete, escolhe os itens com adicionais e informa o endereço pelo CEP.',
  },
  {
    numero: '02',
    titulo: 'PIX, dinheiro ou cartão na entrega',
    descricao:
      'Você conecta sua conta para receber via PIX direto na loja ou aceita dinheiro e maquininha na entrega.',
  },
  {
    numero: '03',
    titulo: 'Painel Kanban e aviso no WhatsApp',
    descricao:
      'Cada pedido chega organizado por coluna na cozinha e o cliente recebe as atualizações no WhatsApp.',
  },
] as const;

/** Seção explicando o fluxo do pedido em três etapas. */
export function SecaoComoFunciona() {
  return (
    <section id="como-funciona" className="bg-site-fundo py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-bold tracking-wide text-site-coral uppercase">
            Fluxo simples
          </p>
          <h2 className="font-titulo text-2xl font-bold text-site-texto sm:text-4xl">
            Como funciona
          </h2>
          {/* TEXTO PROVISÓRIO */}
          <p className="text-base text-site-texto-suave">
            Do link no WhatsApp até a saída do entregador, tudo acontece num lugar só.
          </p>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {PASSOS.map((passo) => (
            <li
              key={passo.numero}
              className="flex flex-col gap-4 rounded-2xl border border-site-cinza-borda bg-site-superficie p-6"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-site-cobalto text-sm font-bold text-white">
                {passo.numero}
              </span>
              <h3 className="font-titulo text-xl font-bold text-site-texto">{passo.titulo}</h3>
              {/* TEXTO PROVISÓRIO */}
              <p className="text-sm leading-relaxed text-site-texto-suave">{passo.descricao}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
