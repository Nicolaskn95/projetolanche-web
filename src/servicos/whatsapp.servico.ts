import {
  type ConexaoWhatsapp,
  type InicioConexaoWhatsapp,
  rotaIniciarConexaoWhatsapp,
  rotaObterWhatsapp,
} from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Conexão do WhatsApp da loja (RF30, RNF04): sempre a da loja da sessão, identificada pelo token de
 * acesso; nada aqui envia identificador de loja (RNF14). O QR Code só passa por aqui, nunca por log
 * nem pelo armazenamento do navegador (RNF08). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/whatsapp`: a situação da conexão, sem QR Code. */
export function obterWhatsapp(tokenAcesso: string): Promise<ConexaoWhatsapp> {
  return chamarRotaComCorpo(rotaObterWhatsapp, { tokenAcesso });
}

/** `POST /api/painel/whatsapp/conexao`: gera o QR Code (ou devolve a situação, se já conectado). */
export function iniciarConexaoWhatsapp(tokenAcesso: string): Promise<InicioConexaoWhatsapp> {
  return chamarRotaComCorpo(rotaIniciarConexaoWhatsapp, { tokenAcesso });
}
