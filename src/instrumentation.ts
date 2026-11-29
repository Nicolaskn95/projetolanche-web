import type { Instrumentation } from "next";

import { montarLinhaErro } from "@/utilitarios/registro-erro";

/**
 * Erro do servidor do Next.js no formato dos logs (RNF13, seção 11.42). Só o caminho da
 * requisição é usado: cabeçalhos e cookies ficam de fora (RNF09). O navegador não escreve log.
 */
export const onRequestError: Instrumentation.onRequestError = (erro, requisicao) => {
  process.stdout.write(
    `${montarLinhaErro({ instante: new Date(), caminho: requisicao.path, erro })}\n`,
  );
};
