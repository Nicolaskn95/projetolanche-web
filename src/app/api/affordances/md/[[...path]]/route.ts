import { GET as converterEmMarkdown } from '@affordances/md/next';

import { somenteEmDesenvolvimento } from '@/utilitarios/agentes-md';

/** Só em desenvolvimento (contratos/decisoes/affordances-md.md). */
export const GET = somenteEmDesenvolvimento(converterEmMarkdown);
