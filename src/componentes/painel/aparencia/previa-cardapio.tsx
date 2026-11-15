import { type CSSProperties, useId } from 'react';

import type { CorHex } from '@/contratos';
import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import { variaveisTema } from '@/tema/contraste';

interface PropriedadesPreviaCardapio {
  readonly nome: string;
  readonly logoUrl: string | null;
  readonly corPrincipal: CorHex;
}

/** Itens de exemplo: a prévia mostra como a cor fica num botão de verdade do cardápio. */
const ITENS_EXEMPLO = [
  { nome: 'X-Salada da casa', preco: 'R$ 24,90' },
  { nome: 'Batata com cheddar', preco: 'R$ 18,00' },
] as const;

/**
 * O topo do cardápio no celular, com o logo e a cor principal (RF12). As variáveis do tema
 * (RNF07) valem só dentro deste bloco: o resto do painel mantém a identidade da plataforma.
 */
export function PreviaCardapio({ nome, logoUrl, corPrincipal }: PropriedadesPreviaCardapio) {
  const idTitulo = useId();
  return (
    <section
      aria-labelledby={idTitulo}
      style={variaveisTema(corPrincipal) as CSSProperties}
      className="flex flex-col gap-4 lg:sticky lg:top-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight">
          Prévia do cardápio
        </h2>
        <p className="text-sm text-texto-suave">Como o cliente vê o topo do cardápio no celular.</p>
      </div>
      <div className="mx-auto w-full max-w-xs overflow-hidden rounded-[2rem] border-8 border-texto bg-fundo shadow-md">
        <div className="flex items-center gap-3 bg-principal px-5 pt-7 pb-10 text-principal-contraste transition-colors">
          <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-superficie text-texto ring-2 ring-principal-contraste/40">
            {logoUrl === null ? (
              <span aria-hidden="true" className="font-titulo text-2xl font-bold">
                {nome.charAt(0).toUpperCase()}
              </span>
            ) : (
              <ImagemArmazenada url={logoUrl} descricao={`Logo de ${nome}`} lado={56} ajuste="contida" className="p-1" />
            )}
          </div>
          <p className="font-titulo text-lg leading-tight font-bold break-words">{nome}</p>
        </div>
        <ul className="-mt-5 flex flex-col gap-3 rounded-t-3xl bg-superficie p-4">
          {ITENS_EXEMPLO.map((item) => (
            <li
              key={item.nome}
              className="flex items-center justify-between gap-3 rounded-2xl border border-borda p-3"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">{item.nome}</span>
                <span className="text-sm text-texto-suave">{item.preco}</span>
              </div>
              <span className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-principal px-4 text-sm font-semibold text-principal-contraste transition-colors">
                Adicionar
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
