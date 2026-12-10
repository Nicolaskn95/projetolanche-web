import { type CSSProperties, useId } from 'react';

import type { CorHex, EstiloCabecalho, PadraoFundo } from '@/contratos';
import { CabecalhoEstilizado } from '@/componentes/cardapio/cabecalho-estilizado';
import { variaveisTema } from '@/tema/contraste';
import { classePadraoFundo } from '@/tema/padroes-fundo';
import { juntarClasses } from '@/utilitarios/juntar-classes';

export interface PropriedadesPreviaCardapio {
  readonly nome: string;
  readonly logoUrl: string | null;
  readonly corPrincipal: CorHex;
  readonly padraoFundo: PadraoFundo;
  readonly estiloCabecalho: EstiloCabecalho;
  readonly capaUrl: string | null;
}

/** Itens de exemplo: a prévia mostra como a cor fica num botão de verdade do cardápio. */
const ITENS_EXEMPLO = [
  { nome: 'X-Salada da casa', preco: 'R$ 24,90' },
  { nome: 'Batata com cheddar', preco: 'R$ 18,00' },
] as const;

/** O celular da prévia, isolado nas variáveis de cor da loja (RNF07). */
export function TelefonePrevia({
  nome,
  logoUrl,
  corPrincipal,
  padraoFundo,
  estiloCabecalho,
  capaUrl,
}: PropriedadesPreviaCardapio) {
  return (
    <div
      style={variaveisTema(corPrincipal) as CSSProperties}
      className="mx-auto w-full max-w-xs overflow-hidden rounded-[2rem] border-8 border-texto bg-fundo shadow-md"
    >
      <CabecalhoEstilizado
        estilo={estiloCabecalho}
        escala="previa"
        nome={nome}
        situacao="Aberta agora"
        logoUrl={logoUrl}
        inicialSemLogo
        capaUrl={capaUrl}
        padraoFundo={padraoFundo}
      />
      <ul className={juntarClasses('flex flex-col gap-3 bg-fundo p-4', classePadraoFundo(padraoFundo))}>
        {ITENS_EXEMPLO.map((item) => (
          <li
            key={item.nome}
            className="flex items-center justify-between gap-3 rounded-2xl border border-borda bg-superficie p-3"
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
  );
}

/**
 * O topo do cardápio no celular, com o logo, a cor principal (RF12) e o estilo do cabeçalho (RF36). As variáveis do tema
 * (RNF07) valem só dentro deste bloco: o resto do painel mantém a identidade da plataforma.
 */
export function PreviaCardapio(props: PropriedadesPreviaCardapio) {
  const idTitulo = useId();
  return (
    <section
      aria-labelledby={idTitulo}
      style={variaveisTema(props.corPrincipal) as CSSProperties}
      className="flex flex-col gap-4 lg:sticky lg:top-22"
    >
      <div className="flex flex-col gap-1">
        <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight">
          Prévia do cardápio
        </h2>
        <p className="text-sm text-texto-suave">Como o cliente vê o topo do cardápio no celular.</p>
      </div>
      <TelefonePrevia {...props} />
    </section>
  );
}
