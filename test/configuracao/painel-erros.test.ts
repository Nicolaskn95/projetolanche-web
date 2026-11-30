import { describe, expect, it } from "vitest";

import { decidirUrlPainelErros } from "@/configuracao/painel-erros";

describe("decidirUrlPainelErros", () => {
  it("vazia ou ausente: item escondido", () => {
    expect(decidirUrlPainelErros("", "production")).toBeNull();
    expect(decidirUrlPainelErros(undefined, "development")).toBeNull();
    expect(decidirUrlPainelErros("   ", "development")).toBeNull();
  });

  it("em produção, só https:// é aceito", () => {
    expect(decidirUrlPainelErros("http://erros.exemplo", "production")).toBeNull();
    expect(decidirUrlPainelErros("erros.exemplo", "production")).toBeNull();
    expect(decidirUrlPainelErros("https://erros.exemplo", "production")).toBe("https://erros.exemplo");
  });

  it("fora de produção, http também vale", () => {
    expect(decidirUrlPainelErros("http://localhost:8000", "development")).toBe("http://localhost:8000");
  });
});
