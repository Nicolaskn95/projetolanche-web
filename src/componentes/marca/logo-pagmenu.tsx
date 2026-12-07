/* eslint-disable @next/next/no-img-element -- SVG da marca, sem otimização de imagem */

interface PropriedadesLogo {
  readonly variante: 'horizontal' | 'icone';
  /** Define a altura (ex.: `h-8`); a largura acompanha, sem deformar. */
  readonly className?: string;
}

const LOGO_CLARA = '/marca/pagmenu-logo.svg';
const LOGO_ESCURA = '/marca/pagmenu-logo-fundo-escuro.svg';
const ICONE = '/marca/pagmenu-icone.svg';

/**
 * Logo do PagMenu (`marca/`), na versão clara ou escura conforme o tema do aparelho.
 * O ícone sozinho só existe para fundo claro: no tema escuro mostra o símbolo da logo escura,
 * recortado (o símbolo ocupa os primeiros 106 de 465 da largura do desenho).
 */
export function LogoPagMenu({ variante, className = '' }: PropriedadesLogo) {
  if (variante === 'horizontal') {
    return (
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={LOGO_ESCURA} />
        <img src={LOGO_CLARA} alt="PagMenu" width={465} height={120} className={`${className} w-auto`} />
      </picture>
    );
  }
  return (
    <span role="img" aria-label="PagMenu" className="inline-flex">
      <img src={ICONE} alt="" width={120} height={120} className={`${className} w-auto dark:hidden`} />
      <span className={`${className} hidden aspect-[106/120] overflow-hidden dark:block`}>
        <img src={LOGO_ESCURA} alt="" width={465} height={120} className="h-full w-auto max-w-none" />
      </span>
    </span>
  );
}
