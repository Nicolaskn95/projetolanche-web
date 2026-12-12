import {
  type ConfiguracaoEntrega,
  type DefinirModoEntregaEntrada,
  type EnderecoLojaEntrada,
  type FaixaDistancia,
  type ListaZonasEntrega,
  type LocalizacaoEnderecoLoja,
  rotaDefinirModoEntrega,
  rotaLocalizarEnderecoLoja,
  rotaObterConfiguracaoEntrega,
  rotaSalvarFaixasDistancia,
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

/** `GET /api/painel/entrega/configuracao`: modo ativo, Ponto da loja, faixas guardadas e raio (RF11). */
export function obterConfiguracaoEntrega(tokenAcesso: string): Promise<ConfiguracaoEntrega> {
  return chamarRotaComCorpo(rotaObterConfiguracaoEntrega, { tokenAcesso });
}

/** `PUT /api/painel/entrega/faixas`: substitui as faixas de distância; vale só a lista final (p8). */
export function salvarFaixasDistancia(tokenAcesso: string, faixas: readonly FaixaDistancia[]): Promise<ConfiguracaoEntrega> {
  return chamarRotaComCorpo(rotaSalvarFaixasDistancia, { tokenAcesso, corpo: { faixas: [...faixas] } });
}

/** `PUT /api/painel/entrega/modo`: troca o modo ativo; a configuração do outro modo fica guardada (p14). */
export function definirModoEntrega(tokenAcesso: string, modoEntrega: DefinirModoEntregaEntrada['modoEntrega']): Promise<ConfiguracaoEntrega> {
  return chamarRotaComCorpo(rotaDefinirModoEntrega, { tokenAcesso, corpo: { modoEntrega } });
}
