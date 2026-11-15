const CAMINHO_DA_SETA = {
  cima: 'M5 12.5 10 7.5l5 5',
  baixo: 'M5 7.5l5 5 5-5',
} as const;

/** Seta dos botões de subir e descer um item na lista. */
export function Seta({ sentido }: { readonly sentido: keyof typeof CAMINHO_DA_SETA }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 fill-none stroke-current stroke-2">
      <path d={CAMINHO_DA_SETA[sentido]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
