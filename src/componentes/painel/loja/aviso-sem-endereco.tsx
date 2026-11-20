/**
 * Loja sem endereço não recebe pedidos (dúvida E2-9). Fica no topo da tela da loja até os
 * dados serem salvos com endereço.
 */
export function AvisoSemEndereco() {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-alerta/40 bg-alerta-fundo px-5 py-4 text-alerta md:px-8">
      <p className="font-titulo text-lg font-bold">Falta o endereço da loja</p>
      <p className="max-w-prose text-base leading-relaxed">
        A loja não recebe pedidos até o endereço ser preenchido. Preencha em Contato e endereço e
        salve os dados.
      </p>
    </div>
  );
}
