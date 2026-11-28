import { type FaturamentoMes, type MesFaturamento, rotaObterFaturamentoMes } from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Faturamento do painel (RF13): sempre o da loja da sessão, identificada pelo token de acesso;
 * nada aqui envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/faturamento`: sem `mes`, o servidor devolve o mês atual no fuso da loja. */
export function obterFaturamentoMes(tokenAcesso: string, mes?: MesFaturamento): Promise<FaturamentoMes> {
  const caminho =
    mes === undefined
      ? rotaObterFaturamentoMes.caminho
      : (`${rotaObterFaturamentoMes.caminho}?${new URLSearchParams({ mes })}` as `/api/${string}`);
  return chamarRotaComCorpo({ ...rotaObterFaturamentoMes, caminho }, { tokenAcesso });
}
