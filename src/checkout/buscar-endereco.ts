import { consultarCep, listarBairrosAtendidos } from '@/servicos/entrega-publica.servico';

import type { ResultadoBusca } from './entrega';

/**
 * O endereço do CEP para o Delivery (RF16). Quando o servidor pede para escolher o bairro, busca a
 * lista dos bairros atendidos; lista vazia é loja que não entrega em bairro nenhum, e o Delivery
 * fica bloqueado como num bairro não atendido (RF11, RF20). Só o slug e o CEP vão para a API.
 */
export async function buscarEndereco(slug: string, cep: string): Promise<ResultadoBusca> {
  const consulta = await consultarCep(slug, cep);
  if (consulta.situacao !== 'escolher_bairro') {
    return consulta;
  }
  const { bairros } = await listarBairrosAtendidos(slug);
  return bairros.length === 0 ? { situacao: 'nao_atendido' } : { situacao: 'escolher_bairro', bairros };
}
