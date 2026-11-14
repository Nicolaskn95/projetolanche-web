import { juntarClasses } from '@/utilitarios/juntar-classes';

/**
 * Indicador de espera que gira (parado para quem pede menos movimento). É só visual: o texto
 * ao lado é que diz o que está acontecendo.
 */
export function Girador({ className }: { readonly className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-girador=""
      className={juntarClasses(
        'size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none',
        className,
      )}
    />
  );
}
