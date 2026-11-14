/** Aviso de erro do formulário inteiro. Sem mensagem não ocupa espaço. */
export function AvisoErro({ mensagem }: { readonly mensagem?: string }) {
  if (!mensagem) {
    return null;
  }
  return (
    <p
      role="alert"
      className="rounded-xl border border-erro/40 bg-erro-fundo px-4 py-3 text-sm font-medium text-erro"
    >
      {mensagem}
    </p>
  );
}
