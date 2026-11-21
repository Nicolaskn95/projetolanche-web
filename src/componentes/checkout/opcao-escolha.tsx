interface PropriedadesOpcaoEscolha<V extends string> {
  /** Nome do grupo de opções (o `name` dos rádios). */
  readonly grupo: string;
  readonly valor: V;
  readonly titulo: string;
  readonly detalhe: string;
  readonly atual: V | null;
  readonly aoEscolher: (valor: V) => void;
  /** Recebe o foco ao aparecer: é para onde o cliente vai depois do passo anterior. */
  readonly focar?: boolean;
}

/** Uma opção de um passo do checkout, em cartão: o rádio, o nome e uma linha que explica. */
export function OpcaoEscolha<V extends string>({ grupo, valor, titulo, detalhe, atual, aoEscolher, focar }: PropriedadesOpcaoEscolha<V>) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border border-borda bg-superficie px-4 py-3 transition-colors hover:border-texto-suave has-checked:border-principal has-checked:bg-principal/10 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto">
      <input
        type="radio"
        name={grupo}
        value={valor}
        checked={atual === valor}
        autoFocus={focar}
        onChange={() => aoEscolher(valor)}
        className="size-5 shrink-0 accent-principal focus-visible:outline-none"
      />
      <span className="flex flex-col">
        <span className="font-semibold">{titulo}</span>{' '}
        <span className="text-sm text-texto-suave">{detalhe}</span>
      </span>
    </label>
  );
}
