import {
  type EnderecoLojaEntrada,
  type ListaZonasEntrega,
  type LocalizacaoEnderecoLoja,
  rotaLocalizarEnderecoLoja,
  rotaAtualizarZonaEntrega,
  rotaCriarZonaEntrega,
  rotaExcluirZonaEntrega,
  rotaListarZonasEntrega,
  type SalvarZonaEntregaEntrada,
  type ZonaEntrega,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/*
 * Zonas de entrega do painel (RF11): sempre as da loja da sessão, identificada pelo token de
 * acesso; nada aqui envia identificador de loja (RNF14). Chame por
 * `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/zonas-entrega`: as zonas da loja, ordenadas por cidade e bairro. */
export function listarZonasEntrega(tokenAcesso: string): Promise<ListaZonasEntrega> {
  return chamarRotaComCorpo(rotaListarZonasEntrega, { tokenAcesso });
}

/** `POST /api/painel/zonas-entrega`: cadastra um bairro atendido com a sua taxa. */
export function criarZonaEntrega(tokenAcesso: string, corpo: SalvarZonaEntregaEntrada): Promise<ZonaEntrega> {
  return chamarRotaComCorpo(rotaCriarZonaEntrega, { tokenAcesso, corpo });
}

/** `PUT /api/painel/zonas-entrega/:zonaId`: substitui cidade, bairro e taxa da zona. */
export const atualizarZonaEntrega = alterarPeloId<ZonaEntrega, SalvarZonaEntregaEntrada>(
  'zonaId',
  rotaAtualizarZonaEntrega,
);

/** `DELETE /api/painel/zonas-entrega/:zonaId`: o bairro passa a ficar fora da área de entrega. */
export function excluirZonaEntrega(tokenAcesso: string, zonaId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirZonaEntrega, { tokenAcesso, parametros: { zonaId } });
}

/**
 * `POST /api/painel/entrega/localizacao`: onde o endereço da loja fica no mapa (RF11, p11). Não grava nada; serviço
 * de mapas fora do ar volta como `nao_encontrado`, nunca como erro. As coordenadas só vão no corpo (S6-6).
 */
export function localizarEnderecoLoja(tokenAcesso: string, endereco: EnderecoLojaEntrada): Promise<LocalizacaoEnderecoLoja> {
  return chamarRotaComCorpo(rotaLocalizarEnderecoLoja, { tokenAcesso, corpo: { endereco } });
}
