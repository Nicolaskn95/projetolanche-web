/**
 * Aviso "Mercado Pago conectado." que a página de retorno deixa para a tela de pagamentos, que abre
 * logo depois (`router.replace`). Fica só em memória, sem URL nem armazenamento do navegador (RNF08).
 * A tela lê o aviso ao montar e o apaga em seguida, para ele aparecer uma única vez.
 */
let avisoPendente = false;

export function guardarAvisoConexao(): void {
  avisoPendente = true;
}

export function lerAvisoConexao(): boolean {
  return avisoPendente;
}

export function apagarAvisoConexao(): void {
  avisoPendente = false;
}
