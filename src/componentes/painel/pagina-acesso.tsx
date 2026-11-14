import type { ComponentType, ReactNode } from 'react';

interface PropriedadesConteudoAcesso {
  readonly titulo: string;
  readonly descricao: string;
}

/** Tela de acesso: título, frase de abertura e o conteúdo (em geral, o formulário). */
export function PaginaAcesso({
  titulo,
  descricao,
  children,
}: PropriedadesConteudoAcesso & { readonly children: ReactNode }) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight text-balance md:text-4xl">
          {titulo}
        </h1>
        <p className="text-base leading-relaxed text-texto-suave md:text-lg">{descricao}</p>
      </div>
      {children}
    </>
  );
}

interface PropriedadesPaginaAcesso extends PropriedadesConteudoAcesso {
  /** Formulário da tela. */
  readonly Formulario: ComponentType;
}

/** Cria a página de uma tela de acesso cujo formulário não depende da URL. */
export function criarPaginaAcesso({ titulo, descricao, Formulario }: PropriedadesPaginaAcesso) {
  function Pagina() {
    return (
      <PaginaAcesso titulo={titulo} descricao={descricao}>
        <Formulario />
      </PaginaAcesso>
    );
  }
  return Pagina;
}
