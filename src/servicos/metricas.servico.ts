import { type MetricasPlataforma, rotaObterMetricasPlataforma } from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Métricas da plataforma (RF34): números da plataforma inteira, sem identificador de loja.
 * Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/admin/metricas`: contadas no servidor na hora da consulta. */
export function obterMetricasPlataforma(tokenAcesso: string): Promise<MetricasPlataforma> {
  return chamarRotaComCorpo(rotaObterMetricasPlataforma, { tokenAcesso });
}
