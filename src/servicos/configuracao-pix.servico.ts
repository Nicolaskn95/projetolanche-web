import {
  type ConfiguracaoPixPlataforma,
  rotaObterConfiguracaoPix,
  rotaObterPixPlataforma,
  rotaSalvarConfiguracaoPix,
  type SalvarConfiguracaoPixEntrada,
} from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * PIX definido pelo Super Admin para a plataforma inteira (seção 1.1, E6-11 (a)). Chame por
 * `useSessao().chamarAutenticado`; a definição é única e nada aqui envia identificador de loja.
 */

/** `GET /api/admin/configuracao-pix`: a definição da plataforma (sem definição gravada, a padrão). */
export function obterConfiguracaoPix(tokenAcesso: string): Promise<ConfiguracaoPixPlataforma> {
  return chamarRotaComCorpo(rotaObterConfiguracaoPix, { tokenAcesso });
}

/** `PUT /api/admin/configuracao-pix`: grava ligado e provedor juntos; vale na hora. */
export const salvarConfiguracaoPix = (
  tokenAcesso: string,
  corpo: SalvarConfiguracaoPixEntrada,
): Promise<ConfiguracaoPixPlataforma> => chamarRotaComCorpo(rotaSalvarConfiguracaoPix, { tokenAcesso, corpo });

/** `GET /api/painel/provedor-pix/plataforma`: a mesma definição, lida pelo lojista (RF29). */
export function obterPixPlataforma(tokenAcesso: string): Promise<ConfiguracaoPixPlataforma> {
  return chamarRotaComCorpo(rotaObterPixPlataforma, { tokenAcesso });
}
