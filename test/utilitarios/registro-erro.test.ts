import { describe, expect, it } from "vitest";

import {
  mascararCaminho,
  montarLinhaErro,
} from "@/utilitarios/registro-erro";

describe("mascararCaminho", () => {
  it("troca o token de acompanhamento por :token", () => {
    expect(mascararCaminho("/loja-x/pedidos/abc123SEGREDO")).toBe(
      "/loja-x/pedidos/:token",
    );
  });

  it("tira a query string, que pode levar token de redefinição", () => {
    expect(mascararCaminho("/painel/redefinir-senha?token=segredo")).toBe(
      "/painel/redefinir-senha",
    );
  });

  it("tira o fragmento e mascara o token com query junto", () => {
    expect(mascararCaminho("/loja-x/pedidos/seg?x=1#y")).toBe(
      "/loja-x/pedidos/:token",
    );
  });

  it("mantém o caminho do cardápio e não confunde outra rota com token", () => {
    expect(mascararCaminho("/loja-x")).toBe("/loja-x");
    expect(mascararCaminho("/loja-x/pedidos")).toBe("/loja-x/pedidos");
    expect(mascararCaminho("/loja-x/checkout")).toBe("/loja-x/checkout");
    expect(mascararCaminho("/a/b/pedidos/seg")).toBe("/a/b/pedidos/seg");
  });
});

describe("montarLinhaErro", () => {
  const instante = new Date("2026-11-29T12:00:00.000Z");

  it("gera uma linha JSON com os campos na ordem do formato de logs", () => {
    const erro = new Error("API respondeu 500");
    const linha = montarLinhaErro({
      instante,
      caminho: "/loja-x?q=1",
      erro,
    });
    expect(linha).not.toContain("\n");
    const objeto = JSON.parse(linha);
    expect(Object.keys(objeto)).toEqual([
      "instante",
      "nivel",
      "contexto",
      "mensagem",
      "caminho",
      "erro",
    ]);
    expect(objeto).toMatchObject({
      instante: "2026-11-29T12:00:00.000Z",
      nivel: "erro",
      contexto: "next",
      caminho: "/loja-x",
      erro: { nome: "Error", mensagem: "API respondeu 500" },
    });
    expect(objeto.erro.pilha).toContain("API respondeu 500");
    expect(typeof objeto.mensagem).toBe("string");
  });

  it("não deixa o token do caminho nem a query na linha", () => {
    const linha = montarLinhaErro({
      instante,
      caminho: "/loja-x/pedidos/TOKENSECRETO?t=OUTRO",
      erro: new Error("falha"),
    });
    expect(linha).not.toContain("TOKENSECRETO");
    expect(linha).not.toContain("OUTRO");
    expect(JSON.parse(linha).caminho).toBe("/loja-x/pedidos/:token");
  });

  it("aceita um erro que não é Error", () => {
    const objeto = JSON.parse(
      montarLinhaErro({ instante, caminho: "/", erro: "texto" }),
    );
    expect(objeto.erro).toEqual({ nome: "Error", mensagem: "texto" });
  });
});
