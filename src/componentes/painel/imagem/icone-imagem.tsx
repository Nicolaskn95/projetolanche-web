import { juntarClasses } from '@/utilitarios/juntar-classes';

/** Ícone de imagem centralizado com texto acessível, para o lugar de uma foto que ainda não foi enviada. */
export function IconeImagem({ className }: { readonly className?: string }) {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={juntarClasses('fill-none stroke-texto-suave stroke-[1.5]', className)}
      >
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <circle cx="9" cy="10" r="2" />
        <path d="m4 18 5-5 3 3 3-3 5 5" />
      </svg>
      <span className="sr-only">Sem foto</span>
    </>
  );
}
