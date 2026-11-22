import type { Metadata } from 'next';

import { TelaRetornoConexao } from '@/componentes/painel/pagamentos/tela-retorno-conexao';

/* O código do OAuth está na URL: a página não pode vazá-la pelo cabeçalho Referer (RNF08). */
export const metadata: Metadata = { title: 'Conectando o Mercado Pago', referrer: 'no-referrer' };

type Parametro = string | string[] | undefined;

/** Só o primeiro valor de um parâmetro repetido na URL. */
function primeiro(valor: Parametro): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

export default async function PaginaRetornoConexao({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, Parametro>>;
}) {
  const { code, state, error } = await searchParams;
  return <TelaRetornoConexao codigo={primeiro(code)} estado={primeiro(state)} erro={primeiro(error)} />;
}
