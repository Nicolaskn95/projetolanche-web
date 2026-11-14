import type { ComponentType } from 'react';

interface PropriedadesPaginaAcesso {
  readonly titulo: string;
  readonly descricao: string;
  /** Formulário da tela. */
  readonly Formulario: ComponentType;
}

/** Cria a página de uma tela de acesso: título, frase de abertura e o formulário. */
export function criarPaginaAcesso({ titulo, descricao, Formulario }: PropriedadesPaginaAcesso) {
  function Pagina() {
    return (
      <>
        <div className="flex flex-col gap-2">
          <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight text-balance md:text-4xl">
            {titulo}
          </h1>
          <p className="text-base leading-relaxed text-texto-suave md:text-lg">{descricao}</p>
        </div>
        <Formulario />
      </>
    );
  }
  return Pagina;
}
