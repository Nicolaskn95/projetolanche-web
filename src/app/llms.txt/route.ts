import { createLlmsTxtHandler } from '@affordances/md/next';

import { PAGINAS_PARA_AGENTES } from '@/utilitarios/paginas-para-agentes';

/** Índice das páginas públicas em markdown para agentes de IA (contratos/decisoes/affordances-md.md). */
export const GET = createLlmsTxtHandler({
  title: 'Projeto Lanche',
  summary: 'Cardápio digital e pedidos para lanchonetes de bairro.',
  sections: () => [{ title: 'Páginas', pages: [...PAGINAS_PARA_AGENTES] }],
});
