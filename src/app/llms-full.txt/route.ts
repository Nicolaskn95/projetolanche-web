import { createLlmsFullHandler } from "@affordances/md/next";

import { somenteEmDesenvolvimento } from "@/utilitarios/agentes-md";
import { PAGINAS_PARA_AGENTES } from "@/utilitarios/paginas-para-agentes";

/** As páginas públicas em markdown num arquivo só (contratos/decisoes/affordances-md.md). */
export const GET = somenteEmDesenvolvimento(
  createLlmsFullHandler({ pages: () => [...PAGINAS_PARA_AGENTES] }),
);
