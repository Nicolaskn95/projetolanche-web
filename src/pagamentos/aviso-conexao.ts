import type { ProvedorPix } from '@/contratos';

/**
 * Provedor da conexão concluída, para o aviso "<provedor> conectado." que a página de retorno deixa para a
 * tela de pagamentos, que abre logo depois (`router.replace`). Fica só em memória, sem URL nem armazenamento
 * do navegador (RNF08). A tela lê o aviso ao montar e o apaga em seguida, para ele aparecer uma única vez.
 */
let provedorPendente: ProvedorPix | null = null;

export function guardarAvisoConexao(provedor: ProvedorPix): void {
  provedorPendente = provedor;
}

export function lerAvisoConexao(): ProvedorPix | null {
  return provedorPendente;
}

export function apagarAvisoConexao(): void {
  provedorPendente = null;
}
