import {
  type ConcluirConexaoProvedorPixEntrada,
  type ConexaoProvedorPix,
  type InicioConexaoProvedorPix,
  rotaConcluirConexaoProvedorPix,
  rotaDesconectarProvedorPix,
  rotaIniciarConexaoProvedorPix,
  rotaObterProvedorPix,
} from '@/contratos';

import { chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/*
 * Conexão da loja com o provedor PIX (RF29): sempre a da loja da sessão, identificada pelo token de
 * acesso; nada aqui envia identificador de loja (RNF14). O código e o estado do OAuth só passam por
 * aqui, nunca por log nem pelo armazenamento do navegador (RNF08). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/provedor-pix`: a situação da conexão. */
export function obterProvedorPix(tokenAcesso: string): Promise<ConexaoProvedorPix> {
  return chamarRotaComCorpo(rotaObterProvedorPix, { tokenAcesso });
}

/** `POST /api/painel/provedor-pix/conexao/inicio`: a URL de autorização do provedor. */
export function iniciarConexaoProvedorPix(tokenAcesso: string): Promise<InicioConexaoProvedorPix> {
  return chamarRotaComCorpo(rotaIniciarConexaoProvedorPix, { tokenAcesso });
}

/** `POST /api/painel/provedor-pix/conexao`: conclui a conexão com o `code` e o `state` do retorno. */
export function concluirConexaoProvedorPix(
  tokenAcesso: string,
  corpo: ConcluirConexaoProvedorPixEntrada,
): Promise<ConexaoProvedorPix> {
  return chamarRotaComCorpo(rotaConcluirConexaoProvedorPix, { tokenAcesso, corpo });
}

/** `DELETE /api/painel/provedor-pix/conexao`: desconecta a loja (E3-6 (b)); 204 sem corpo. */
export function desconectarProvedorPix(tokenAcesso: string): Promise<void> {
  return chamarRotaSemCorpo(rotaDesconectarProvedorPix, { tokenAcesso });
}
