/**
 * Aviso de loja fechada (RF23): o cliente vê o cardápio e monta o item, mas a loja não está
 * recebendo pedidos. O bloqueio do pedido fica no checkout (decisão 4 da etapa 1).
 */
export function AvisoLojaFechada() {
  return (
    <p role="status" className="rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm leading-relaxed">
      <strong className="font-semibold">A loja está fechada agora.</strong> Você pode ver o cardápio, mas ela não
      está recebendo pedidos.
    </p>
  );
}
