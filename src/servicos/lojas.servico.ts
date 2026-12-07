import {
  type AtualizarCorPrincipalEntrada,
  type ConsultaCepPainel,
  type AtualizarDadosLojaEntrada,
  type AtualizarFaixasAceiteEntrada,
  type AtualizarEstiloCabecalhoEntrada,
  type AtualizarHorariosLojaEntrada,
  type AtualizarPadraoFundoEntrada,
  type AtualizarPrazoAceiteEntrada,
  type AtualizarRegrasPedidoEntrada,
  type DefinirLojaPausadaEntrada,
  type LojaPainel,
  rotaAtualizarCorPrincipal,
  rotaAtualizarDadosLoja,
  rotaAtualizarEstiloCabecalho,
  rotaAtualizarFaixasAceite,
  rotaAtualizarHorariosLoja,
  rotaAtualizarPadraoFundo,
  rotaAtualizarPrazoAceite,
  rotaAtualizarRegrasPedido,
  rotaConsultarCepPainel,
  rotaDefinirLojaPausada,
  rotaEnviarCapa,
  rotaEnviarLogo,
  rotaObterLoja,
  rotaRemoverCapa,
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

/**
 * `GET /api/painel/loja/cep/:cep`: o endereço do CEP para preencher o da loja (RF23, item 12). Serviço de
 * CEP fora do ar volta como `indisponivel`, nunca como erro.
 */
export function consultarCepPainel(tokenAcesso: string, cep: string): Promise<ConsultaCepPainel> {
  return chamarRotaComCorpo(rotaConsultarCepPainel, { tokenAcesso, parametros: { cep } });
}

/** `PUT /api/painel/loja/dados`: substitui nome, telefone e endereço (RF23). */
export const atualizarDadosLoja = salvarParteDaLoja<AtualizarDadosLojaEntrada>(rotaAtualizarDadosLoja);

/** `PUT /api/painel/loja/horarios`: substitui o horário da semana inteira (RF23). */
export const atualizarHorariosLoja =
  salvarParteDaLoja<AtualizarHorariosLojaEntrada>(rotaAtualizarHorariosLoja);

/** `PUT /api/painel/loja/cor-principal`: a cor dos botões e do cabeçalho do cardápio (RF12). */
export const atualizarCorPrincipal =
  salvarParteDaLoja<AtualizarCorPrincipalEntrada>(rotaAtualizarCorPrincipal);

/** `PUT /api/painel/loja/padrao-fundo`: o padrão decorativo do fundo do cardápio (RF35). */
export const atualizarPadraoFundo =
  salvarParteDaLoja<AtualizarPadraoFundoEntrada>(rotaAtualizarPadraoFundo);

/** `PUT /api/painel/loja/estilo-cabecalho`: o estilo do topo do cardápio (RF36). */
export const atualizarEstiloCabecalho =
  salvarParteDaLoja<AtualizarEstiloCabecalhoEntrada>(rotaAtualizarEstiloCabecalho);

/** `PATCH /api/painel/loja/pausada`: pausa ou retoma o recebimento de pedidos (RF24). */
export const definirLojaPausada = salvarParteDaLoja<DefinirLojaPausadaEntrada>(rotaDefinirLojaPausada);

/** `PUT /api/painel/loja/regras-pedido`: pedido mínimo e tempos estimados (RF25). */
export const atualizarRegrasPedido =
  salvarParteDaLoja<AtualizarRegrasPedidoEntrada>(rotaAtualizarRegrasPedido);

/** `PUT /api/painel/loja/prazo-aceite`: prazo para aceitar um pedido novo, de 5 a 60 min (RF37). */
export const atualizarPrazoAceite =
  salvarParteDaLoja<AtualizarPrazoAceiteEntrada>(rotaAtualizarPrazoAceite);

/** `PUT /api/painel/loja/faixas-aceite`: início do amarelo e do vermelho da coluna Novo (item 14). */
export const atualizarFaixasAceite =
  salvarParteDaLoja<AtualizarFaixasAceiteEntrada>(rotaAtualizarFaixasAceite);

/** Rota que envia uma imagem em `multipart/form-data` e devolve a loja inteira. */
type RotaImagemDaLoja = typeof rotaEnviarLogo | typeof rotaEnviarCapa;

/** Função de serviço de uma rota de envio de imagem; o arquivo já vai comprimido (`comprimirImagem`). */
function enviarImagemDaLoja(rota: RotaImagemDaLoja) {
  return (tokenAcesso: string, imagem: Blob): Promise<LojaPainel> =>
    chamarRotaComCorpo(rota, { tokenAcesso, arquivo: { campo: rota.entrada.arquivo.campo, conteudo: imagem } });
}

/** `PUT /api/painel/loja/logo`: envia ou troca o logo, em `multipart/form-data` (RF12). */
export const enviarLogo = enviarImagemDaLoja(rotaEnviarLogo);

/** `DELETE /api/painel/loja/logo`: tira o logo da loja. Responde 204, mesmo sem logo. */
export function removerLogo(tokenAcesso: string): Promise<void> {
  return chamarRotaSemCorpo(rotaRemoverLogo, { tokenAcesso });
}

/** `PUT /api/painel/loja/capa`: envia ou troca a foto de capa, como o logo (RF36). */
export const enviarCapa = enviarImagemDaLoja(rotaEnviarCapa);

/** `DELETE /api/painel/loja/capa`: tira a foto de capa da loja. Responde 204, mesmo sem capa. */
export function removerCapa(tokenAcesso: string): Promise<void> {
  return chamarRotaSemCorpo(rotaRemoverCapa, { tokenAcesso });
}
