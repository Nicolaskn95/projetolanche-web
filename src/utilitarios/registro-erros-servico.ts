/**
 * Configuração do SDK do GlitchTip no servidor do Next.js (RNF13, seção 11.43). Sem dado pessoal
 * (RNF09): nada de PII, integrações automáticas, cabeçalho, cookie, IP, corpo ou query string.
 */

type EventoComDadosDaRequisicao = {
  request?: unknown;
  user?: unknown;
  breadcrumbs?: unknown;
};

/** Apaga do evento tudo que poderia levar dado pessoal da requisição. */
export function limparEvento<T extends EventoComDadosDaRequisicao>(evento: T) {
  const { request, user, breadcrumbs, ...resto } = evento;
  void request;
  void user;
  void breadcrumbs;
  return resto;
}

export type EntradaOpcoesRegistroErros = {
  dsn: string | undefined;
  ambiente: string | undefined;
  release?: string;
};

/** Opções do `Sentry.init`, ou `null` quando a DSN está vazia (desligado, sem chamada de rede). */
export function opcoesRegistroErros({ dsn, ambiente, release }: EntradaOpcoesRegistroErros) {
  const dsnLimpa = dsn?.trim();
  if (!dsnLimpa) {
    return null;
  }
  return {
    dsn: dsnLimpa,
    environment: ambiente,
    release,
    sendDefaultPii: false,
    defaultIntegrations: false as const,
    integrations: [],
    beforeSend: limparEvento,
  };
}
