import { redefinirSenhaEntradaSchema } from '@/contratos';

/**
 * Token de redefinição lido do `?token=` do link (RF22), validado pelo contrato onde entra.
 * Ausente, repetido ou fora do formato, não há token: a tela mostra o link inválido sem
 * chamar a API.
 */
export function tokenRedefinicaoDoLink(valor: string | string[] | undefined): string | undefined {
  const resultado = redefinirSenhaEntradaSchema.shape.token.safeParse(valor);
  return resultado.success ? resultado.data : undefined;
}
