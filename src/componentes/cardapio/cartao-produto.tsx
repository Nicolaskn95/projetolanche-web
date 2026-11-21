'use client';

import { AgentSkip, AgentText } from '@affordances/md/react';
import { useState } from 'react';

import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import type { ProdutoPublico } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { juntarClasses } from '@/utilitarios/juntar-classes';
import { marcaDeIndisponivel } from '@/utilitarios/personalizacao-item';

import type { DisponibilidadeLoja } from './aviso-loja-indisponivel';
import { PersonalizacaoItem } from './personalizacao-item';

/** Lado da foto, em pixels, reservado antes de a imagem chegar (sem salto de layout). */
const LADO_FOTO = 112;

interface PropriedadesCartaoProduto {
  readonly produto: ProdutoPublico;
  /** A foto está na primeira dobra da tela e carrega já. */
  readonly naPrimeiraDobra: boolean;
  /** Sem receber pedidos, a personalização abre do mesmo jeito, com o aviso da loja (RF20). */
  readonly disponibilidade: DisponibilidadeLoja;
}

/**
 * Um produto do cardápio: nome, descrição, preço e foto (RF01). Tocar no produto disponível
 * abre a personalização do item (RF02). Esgotado, ou sem opções para montar o item (dúvida 2),
 * aparece marcado e sem ação.
 */
export function CartaoProduto({ produto, naPrimeiraDobra, disponibilidade }: PropriedadesCartaoProduto) {
  const [personalizando, setPersonalizando] = useState(false);
  const marca = marcaDeIndisponivel(produto);
  const idNome = `produto-${produto.id}`;
  return (
    <>
      <article
        aria-labelledby={idNome}
        className={juntarClasses(
          'relative flex gap-4 rounded-2xl border border-borda bg-superficie p-4 shadow-sm',
          !marca &&
            'transition-colors hover:border-texto-suave active:bg-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto',
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={idNome} className="font-titulo text-lg leading-snug font-bold text-balance">
            {marca ? (
              produto.nome
            ) : (
              <button
                type="button"
                onClick={() => setPersonalizando(true)}
                className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none"
              >
                {produto.nome}
              </button>
            )}
          </h3>
          {produto.descricao && (
            <p className="line-clamp-3 text-sm leading-relaxed text-texto-suave">{produto.descricao}</p>
          )}
          <PrecoProduto preco={produto.preco} marca={marca} />
        </div>
        <FotoProduto produto={produto} naPrimeiraDobra={naPrimeiraDobra} apagada={marca !== null} />
      </article>
      {personalizando && <PersonalizacaoItem produto={produto} disponibilidade={disponibilidade} aoFechar={() => setPersonalizando(false)} />}
    </>
  );
}

type Marca = ReturnType<typeof marcaDeIndisponivel>;

/** O preço e, ao lado, a marca de indisponível ou o sinal de que dá para adicionar. */
function PrecoProduto({ preco, marca }: { readonly preco: number; readonly marca: Marca }) {
  return (
    <p className="mt-auto flex flex-wrap items-center gap-2 pt-2">
      <AgentText md={formatarCentavos(preco)}>
        <span className={juntarClasses('font-semibold tabular-nums', marca !== null && 'text-texto-suave line-through')}>
          {formatarCentavos(preco)}
        </span>
      </AgentText>
      {marca ? (
        <span className="rounded-full bg-texto px-2.5 py-0.5 text-xs font-semibold text-fundo">{marca}</span>
      ) : (
        <AgentSkip>
          <span
            aria-hidden
            className="ml-auto grid size-9 place-items-center rounded-full bg-principal text-2xl leading-none font-bold text-principal-contraste shadow-sm"
          >
            +
          </span>
        </AgentSkip>
      )}
    </p>
  );
}

interface PropriedadesFotoProduto extends Pick<PropriedadesCartaoProduto, 'produto' | 'naPrimeiraDobra'> {
  /** O produto não pode ser adicionado: a foto fica apagada. */
  readonly apagada: boolean;
}

function FotoProduto({ produto, naPrimeiraDobra, apagada }: PropriedadesFotoProduto) {
  if (!produto.fotoUrl) {
    return null;
  }
  return (
    <div className="size-28 shrink-0 overflow-hidden rounded-xl bg-borda">
      <ImagemArmazenada
        url={produto.fotoUrl}
        descricao={produto.nome}
        lado={LADO_FOTO}
        ajuste="cortada"
        carregamento={naPrimeiraDobra ? 'eager' : 'lazy'}
        className={juntarClasses(apagada && 'opacity-50 grayscale')}
      />
    </div>
  );
}
