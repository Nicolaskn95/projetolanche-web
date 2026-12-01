import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sentry = vi.hoisted(() => ({ init: vi.fn(), captureException: vi.fn() }));
vi.mock("@sentry/node", () => sentry);

import { onRequestError, register } from "@/instrumentation";

const requisicao = { path: "/loja/pedidos/SEGREDO?a=b", method: "GET", headers: {} };
const contexto = {
  routerKind: "App Router" as const,
  routePath: "/[slug]/pedidos/[token]",
  routeType: "render" as const,
  revalidateReason: undefined,
};

describe("GlitchTip no servidor do Next.js", () => {
  beforeEach(() => {
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("REGISTRO_ERROS_DSN", "http://chave@erros.exemplo/1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    sentry.init.mockClear();
    sentry.captureException.mockClear();
  });

  it("register inicia o SDK só no runtime nodejs e com DSN", async () => {
    await register();
    expect(sentry.init).toHaveBeenCalledTimes(1);
    expect(sentry.init.mock.calls[0][0]).toMatchObject({ sendDefaultPii: false });
  });

  it("register não inicia no runtime edge", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await register();
    expect(sentry.init).not.toHaveBeenCalled();
  });

  it("register não inicia com DSN vazia", async () => {
    vi.stubEnv("REGISTRO_ERROS_DSN", "");
    await register();
    expect(sentry.init).not.toHaveBeenCalled();
  });

  it("onRequestError manda o erro uma vez, com o caminho mascarado", async () => {
    await register();
    const erro = new Error("API 500");
    await onRequestError(erro, requisicao, contexto);
    expect(sentry.captureException).toHaveBeenCalledTimes(1);
    const [enviado, extra] = sentry.captureException.mock.calls[0];
    expect(enviado).toBe(erro);
    expect(JSON.stringify(extra)).not.toContain("SEGREDO");
    expect(extra).toMatchObject({ tags: { caminho: "/loja/pedidos/:token" } });
  });

  it("sem DSN, onRequestError não chama o SDK", async () => {
    vi.stubEnv("REGISTRO_ERROS_DSN", "");
    await register();
    await onRequestError(new Error("x"), requisicao, contexto);
    expect(sentry.captureException).not.toHaveBeenCalled();
  });
});
