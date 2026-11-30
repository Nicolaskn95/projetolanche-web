import type { Instrumentation } from "next";

import { mascararCaminho, montarLinhaErro } from "@/utilitarios/registro-erro";
import { opcoesRegistroErros } from "@/utilitarios/registro-erros-servico";

type Sdk = typeof import("@sentry/node");

/** SDK do GlitchTip, só depois de iniciado em `register` (servidor Node, com DSN). */
let sdk: Sdk | null = null;

/** Inicia o GlitchTip só no servidor do Next.js e com `REGISTRO_ERROS_DSN` (seção 11.43). */
export async function register() {
  sdk = null;
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  const opcoes = opcoesRegistroErros({
    dsn: process.env.REGISTRO_ERROS_DSN,
    ambiente: process.env.NODE_ENV,
  });
  if (!opcoes) {
    return;
  }
  const sentry = await import("@sentry/node");
  sentry.init(opcoes);
  sdk = sentry;
}

/**
 * Erro do servidor do Next.js no formato dos logs (RNF13, seção 11.42) e no GlitchTip. Só o
 * caminho da requisição é usado, já mascarado: cabeçalhos e cookies ficam de fora (RNF09).
 */
export const onRequestError: Instrumentation.onRequestError = (erro, requisicao) => {
  process.stdout.write(
    `${montarLinhaErro({ instante: new Date(), caminho: requisicao.path, erro })}\n`,
  );
  sdk?.captureException(erro, { tags: { caminho: mascararCaminho(requisicao.path) } });
};
