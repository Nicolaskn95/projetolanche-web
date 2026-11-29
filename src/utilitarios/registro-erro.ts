/**
 * Linha de log do servidor do Next.js (RNF13, seção 11.42): uma linha JSON com os campos
 * `instante`, `nivel`, `contexto`, `mensagem`, `caminho` e `erro`. Só estes campos entram, para
 * que dado pessoal, cabeçalho e cookie não tenham onde ir (RNF09).
 */

const ACOMPANHAMENTO_DO_PEDIDO = /^(\/[^/]+\/pedidos\/)[^/]+$/;

/**
 * O caminho sem query string nem fragmento (podem levar o token de redefinição de senha) e,
 * em `/<slug>/pedidos/<token>`, com o token de acompanhamento trocado por `:token` (RF17).
 */
export function mascararCaminho(caminho: string): string {
  const semQuery = caminho.split(/[?#]/)[0];
  return semQuery.replace(ACOMPANHAMENTO_DO_PEDIDO, "$1:token");
}

export type EntradaLinhaErro = {
  instante: Date;
  caminho: string;
  erro: unknown;
};

function descreverErro(erro: unknown) {
  if (erro instanceof Error) {
    return { nome: erro.name, mensagem: erro.message, pilha: erro.stack };
  }
  return { nome: "Error", mensagem: String(erro) };
}

export function montarLinhaErro({
  instante,
  caminho,
  erro,
}: EntradaLinhaErro): string {
  return JSON.stringify({
    instante: instante.toISOString(),
    nivel: "erro",
    contexto: "next",
    mensagem: "Erro inesperado no servidor do Next.js",
    caminho: mascararCaminho(caminho),
    erro: descreverErro(erro),
  });
}
