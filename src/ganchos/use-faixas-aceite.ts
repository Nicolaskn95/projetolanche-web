'use client';

import { FAIXAS_ACEITE_PADRAO, type FaixasAceite } from '@/contratos';
import { obterLoja } from '@/servicos/lojas.servico';

import { useRecursoDaSessao } from './use-recurso-da-sessao';

/**
 * As faixas amarela e vermelha da coluna Novo (item 14), lidas com a loja. Enquanto a loja não
 * chega, ou se ela não abrir, valem as faixas padrão: o Kanban não espera por elas.
 */
export function useFaixasAceite(): { readonly faixas: FaixasAceite; readonly recarregar: () => void } {
  const { estado, acoes } = useRecursoDaSessao(obterLoja);
  return {
    faixas: estado.situacao === 'pronto' ? estado.valor.faixasAceite : FAIXAS_ACEITE_PADRAO,
    recarregar: acoes.recarregar,
  };
}
