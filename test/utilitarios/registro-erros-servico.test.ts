import { describe, expect, it } from "vitest";

import {
  limparEvento,
  opcoesRegistroErros,
} from "@/utilitarios/registro-erros-servico";

describe("opcoesRegistroErros", () => {
  it("com DSN vazia ou ausente, não configura nada (sem rede)", () => {
    expect(opcoesRegistroErros({ dsn: "", ambiente: "production" })).toBeNull();
    expect(opcoesRegistroErros({ dsn: undefined, ambiente: "x" })).toBeNull();
    expect(opcoesRegistroErros({ dsn: "   ", ambiente: "x" })).toBeNull();
  });

  it("com DSN, não captura dado pessoal nem integrações automáticas", () => {
    const opcoes = opcoesRegistroErros({
      dsn: "http://chave@erros.exemplo/1",
      ambiente: "production",
      release: "1.0.0",
    });
    expect(opcoes).toMatchObject({
      dsn: "http://chave@erros.exemplo/1",
      environment: "production",
      release: "1.0.0",
      sendDefaultPii: false,
      defaultIntegrations: false,
      integrations: [],
      beforeSend: limparEvento,
    });
  });
});

describe("limparEvento", () => {
  it("apaga request, user e breadcrumbs e mantém o resto", () => {
    const evento = limparEvento({
      message: "falha",
      request: { url: "/a?token=1", cookies: { s: "1" } },
      user: { ip_address: "1.2.3.4" },
      breadcrumbs: [{ message: "x" }],
      tags: { caminho: "/a" },
    });
    expect(evento).toEqual({ message: "falha", tags: { caminho: "/a" } });
  });
});
