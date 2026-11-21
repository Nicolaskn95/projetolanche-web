import { type BairrosAtendidos, type ConsultaCep, rotaConsultarCep, rotaListarBairrosAtendidos } from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Entrega vista pelo cliente final (RF16, RF11): a loja vem só do slug da URL; nada de token
 * nem `tenantId` (RNF14). Chamadas do navegador, no checkout. Nenhuma leva endereço lembrado
 * no aparelho: só o slug e, na consulta, o CEP (E2-1 revista).
 */

/** `GET /api/publico/lojas/:slug/entrega/bairros`: os bairros atendidos, com a taxa de cada um. */
export function listarBairrosAtendidos(slug: string): Promise<BairrosAtendidos> {
  return chamarRotaComCorpo(rotaListarBairrosAtendidos, { parametros: { slug } });
}

/** `GET /api/publico/lojas/:slug/entrega/cep/:cep`: o endereço do CEP e se a loja entrega nele. */
export function consultarCep(slug: string, cep: string): Promise<ConsultaCep> {
  return chamarRotaComCorpo(rotaConsultarCep, { parametros: { slug, cep } });
}
