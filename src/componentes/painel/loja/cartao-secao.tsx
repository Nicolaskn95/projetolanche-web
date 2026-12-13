import { type ReactNode, useId } from 'react';

export const ESTILO_CARTAO = 'flex flex-col gap-6 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8';

interface PropriedadesCabecalhoCartao {
  readonly titulo: string;
  readonly descricao: string;
  readonly idTitulo: string;
  /** Nível do título; `h3` quando o cartão está dentro de um grupo com `h2`. */
  readonly nivelTitulo?: 'h2' | 'h3';
  /** O título pode receber o foco (alvo de um link). */
  readonly focavel?: boolean;
}

/** Título e descrição de um cartão do painel. */
export function CabecalhoCartao({ titulo, descricao, idTitulo, nivelTitulo: Titulo = 'h2', focavel }: PropriedadesCabecalhoCartao) {
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo
        id={idTitulo}
        tabIndex={focavel ? -1 : undefined}
        className="font-titulo text-xl font-bold tracking-tight focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto md:text-2xl"
      >
        {titulo}
      </Titulo>
      <p className="max-w-prose text-base leading-relaxed text-texto-suave">{descricao}</p>
    </div>
  );
}

interface PropriedadesCartaoSecao {
  readonly titulo: string;
  readonly descricao: string;
  /** Id do cartão, alvo de links `#id`. */
  readonly ancora?: string;
  readonly children: ReactNode;
}

/** Cartão com campos da tela Loja, sem botão: quem salva é a barra de alterações (R6-11). */
export function CartaoSecao({ titulo, descricao, ancora, children }: PropriedadesCartaoSecao) {
  const idTitulo = useId();
  return (
    <section id={ancora} aria-labelledby={idTitulo} className={ESTILO_CARTAO}>
      <CabecalhoCartao titulo={titulo} descricao={descricao} idTitulo={idTitulo} />
      {children}
    </section>
  );
}
