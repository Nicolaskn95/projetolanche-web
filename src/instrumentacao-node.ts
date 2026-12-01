import { montarLinhaErro } from "@/utilitarios/registro-erro";

/** Escreve a linha JSON do erro na saída padrão; só o runtime Node a carrega (RNF13, seção 11.42). */
export function escreverLinhaErro(caminho: string, erro: unknown): void {
  process.stdout.write(`${montarLinhaErro({ instante: new Date(), caminho, erro })}\n`);
}
