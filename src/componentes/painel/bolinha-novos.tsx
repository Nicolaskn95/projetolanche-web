/** "2 pedidos aguardando aceite" / "1 pedido aguardando aceite": a frase dos nomes acessíveis (S4-12, R4-7). */
export function frasePedidosAguardando(novos: number): string {
  return `${novos} ${novos === 1 ? 'pedido' : 'pedidos'} aguardando aceite`;
}

/**
 * Onde a bolinha fica: sobre o ícone (barra recolhida, botão do menu), no canto do círculo do sino
 * (R4-12) ou à direita do rótulo (barra aberta, gaveta).
 */
const POSICAO_BOLINHA = {
  sobre: 'absolute -top-1.5 -right-2 ring-2 ring-superficie',
  canto: 'absolute -top-0.5 -right-0.5 ring-2 ring-superficie',
  aoLado: 'ml-auto',
} as const;

/** A bolinha vermelha com o número de pedidos em Novo (R4-4, R4-7, R4-10); some com zero. */
export function BolinhaNovos({ novos, posicao = 'sobre' }: { readonly novos: number; readonly posicao?: keyof typeof POSICAO_BOLINHA }) {
  return (
    novos > 0 && (
      <span
        aria-hidden
        data-bolinha-novos={posicao}
        className={`grid h-5 min-w-5 place-items-center rounded-full bg-erro px-1.5 text-xs leading-none font-bold text-fundo tabular-nums ${POSICAO_BOLINHA[posicao]}`}
      >
        {novos}
      </span>
    )
  );
}
