import {
  type AtualizarCorPrincipalEntrada,
  type AtualizarDadosLojaEntrada,
  type AtualizarHorariosLojaEntrada,
  type AtualizarRegrasPedidoEntrada,
  type DefinirLojaPausadaEntrada,
  type LojaPainel,
  rotaAtualizarCorPrincipal,
  rotaAtualizarDadosLoja,
  rotaAtualizarHorariosLoja,
  rotaAtualizarRegrasPedido,
  rotaDefinirLojaPausada,
  rotaEnviarLogo,
  rotaObterLoja,
  rotaRemoverLogo,
} from '@/contratos';

import { chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/*
 * Rotas do painel: a loja é sempre a da sessão, identificada pelo token de acesso. Nada aqui
 * envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`, que
 * entrega o token e o renova quando a API responde NAO_AUTENTICADO.
 */

/** Rota que muda uma parte da loja e devolve a loja inteira, já com a mudança. */
type RotaParteDaLoja = Parameters<typeof chamarRotaComCorpo<LojaPainel>>[0];

/** Função de serviço de uma rota `PUT` ou `PATCH /api/painel/loja/<parte>`. */
function salvarParteDaLoja<E>(rota: RotaParteDaLoja) {
  return (tokenAcesso: string, corpo: E): Promise<LojaPainel> =>
    chamarRotaComCorpo(rota, { tokenAcesso, corpo });
}

/** `GET /api/painel/loja`: os dados da loja da sessão. */
export function obterLoja(tokenAcesso: string): Promise<LojaPainel> {
  return chamarRotaComCorpo(rotaObterLoja, { tokenAcesso });
}

/** `PUT /api/painel/loja/dados`: substitui nome, telefone e endereço (RF23). */
export const atualizarDadosLoja = salvarParteDaLoja<AtualizarDadosLojaEntrada>(rotaAtualizarDadosLoja);

/** `PUT /api/painel/loja/horarios`: substitui o horário da semana inteira (RF23). */
export const atualizarHorariosLoja =
  salvarParteDaLoja<AtualizarHorariosLojaEntrada>(rotaAtualizarHorariosLoja);

/** `PUT /api/painel/loja/cor-principal`: a cor dos botões e do cabeçalho do cardápio (RF12). */
export const atualizarCorPrincipal =
  salvarParteDaLoja<AtualizarCorPrincipalEntrada>(rotaAtualizarCorPrincipal);

/** `PATCH /api/painel/loja/pausada`: pausa ou retoma o recebimento de pedidos (RF24). */
export const definirLojaPausada = salvarParteDaLoja<DefinirLojaPausadaEntrada>(rotaDefinirLojaPausada);

/** `PUT /api/painel/loja/regras-pedido`: pedido mínimo e tempos estimados (RF25). */
export const atualizarRegrasPedido =
  salvarParteDaLoja<AtualizarRegrasPedidoEntrada>(rotaAtualizarRegrasPedido);

/**
 * `PUT /api/painel/loja/logo`: envia ou troca o logo, em `multipart/form-data` (RF12). O
 * arquivo já vai comprimido (`comprimirImagem`), no campo definido pelo contrato.
 */
export function enviarLogo(tokenAcesso: string, logo: Blob): Promise<LojaPainel> {
  return chamarRotaComCorpo(rotaEnviarLogo, {
    tokenAcesso,
    arquivo: { campo: rotaEnviarLogo.entrada.arquivo.campo, conteudo: logo },
  });
}

/** `DELETE /api/painel/loja/logo`: tira o logo da loja. Responde 204, mesmo sem logo. */
export function removerLogo(tokenAcesso: string): Promise<void> {
  return chamarRotaSemCorpo(rotaRemoverLogo, { tokenAcesso });
}
