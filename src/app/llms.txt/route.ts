import { createLlmsTxtHandler } from "@affordances/md/next";

import { somenteEmDesenvolvimento } from "@/utilitarios/agentes-md";
import { PAGINAS_PARA_AGENTES } from "@/utilitarios/paginas-para-agentes";

/** Índice das páginas públicas em markdown para agentes de IA (contratos/decisoes/affordances-md.md). */
export const GET = somenteEmDesenvolvimento(
  createLlmsTxtHandler({
    title: "PagMenu",
    summary: "Cardápio digital e pedidos para lanchonetes de bairro.",
    sections: () => [{ title: "Páginas", pages: [...PAGINAS_PARA_AGENTES] }],
  }),
);
