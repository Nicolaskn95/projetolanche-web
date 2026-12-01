import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequestError } from "@/instrumentation";

describe("onRequestError", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("escreve uma linha JSON na saída padrão, sem dado da requisição além do caminho mascarado", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.useFakeTimers({ now: new Date("2026-11-29T12:00:00.000Z") });
    const escrever = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    await onRequestError(
      new Error("API 500"),
      {
        path: "/loja-x/pedidos/SEGREDO?a=b",
        method: "GET",
        headers: { cookie: "sessao=SEGREDO" },
      },
      {
        routerKind: "App Router",
        routePath: "/[slug]/pedidos/[token]",
        routeType: "render",
        revalidateReason: undefined,
      },
    );
    expect(escrever).toHaveBeenCalledTimes(1);
    const texto = String(escrever.mock.calls[0][0]);
    expect(texto.endsWith("\n")).toBe(true);
    expect(texto).not.toContain("SEGREDO");
    expect(JSON.parse(texto)).toMatchObject({
      instante: "2026-11-29T12:00:00.000Z",
      nivel: "erro",
      contexto: "next",
      caminho: "/loja-x/pedidos/:token",
    });
  });
});
