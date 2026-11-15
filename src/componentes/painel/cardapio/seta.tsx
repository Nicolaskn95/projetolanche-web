/** Seta dos botões de subir e descer um item na lista. */
export function Seta({ sentido }: { readonly sentido: 'cima' | 'baixo' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 fill-none stroke-current stroke-2">
      <path d={sentido === 'cima' ? 'M5 12.5 10 7.5l5 5' : 'M5 7.5l5 5 5-5'} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
