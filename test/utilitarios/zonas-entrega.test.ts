import { describe, expect, it } from "vitest";

import {
  comZonaSalva,
  entradaDaZona,
  esquemaFormularioZona,
  nomeDaZona,
  semZona,
  textosDaZona,
} from "@/utilitarios/zonas-entrega";

import { zonaCentro, zonaMooca } from "../apoio/entregas";

describe("zonas de entrega no painel", () => {
  it("mostra a zona com a taxa em reais, como o campo aceita", () => {
    expect(textosDaZona(zonaCentro)).toEqual({
      cidade: "São Paulo",
      bairro: "Centro",
      taxa: "5,00",
    });
  });

  it("zona nova começa com os campos vazios", () => {
    expect(textosDaZona(undefined)).toEqual({
      cidade: "",
      bairro: "",
      taxa: "",
    });
  });

  it("monta a entrada da rota com a taxa em centavos, sem mexer nos nomes", () => {
    expect(
      entradaDaZona({ cidade: "são paulo", bairro: " Centro ", taxa: "R$ 4,50" }),
    ).toEqual({
      cidade: "são paulo",
      bairro: " Centro ",
      taxa: 450,
    });
  });

  it("taxa zero digitada é entrega grátis; em branco não vale", () => {
    expect(
      esquemaFormularioZona.safeParse(
        entradaDaZona({ cidade: "a", bairro: "b", taxa: "R$ 0,00" }),
      ).data,
    ).toMatchObject({ taxa: 0 });
    const branco = esquemaFormularioZona.safeParse(
      entradaDaZona({ cidade: "a", bairro: "b", taxa: "" }),
    );
    expect(branco.error?.issues[0].message).toBe(
      "Informe a taxa. Digite 0 para entrega grátis.",
    );
  });

  it("nomeia a zona pelo bairro e a cidade", () => {
    expect(nomeDaZona(zonaMooca)).toBe("Mooca, São Paulo");
  });

  it("a zona salva troca a de mesmo id no lugar ou entra no fim", () => {
    const editada = { ...zonaCentro, taxa: 900 };
    expect(comZonaSalva({ zonas: [zonaCentro, zonaMooca] }, editada)).toEqual({
      zonas: [editada, zonaMooca],
    });
    expect(comZonaSalva({ zonas: [zonaMooca] }, zonaCentro)).toEqual({
      zonas: [zonaMooca, zonaCentro],
    });
  });

  it("a zona excluída sai da lista", () => {
    expect(semZona({ zonas: [zonaCentro, zonaMooca] }, zonaCentro.id)).toEqual({
      zonas: [zonaMooca],
    });
  });
});
