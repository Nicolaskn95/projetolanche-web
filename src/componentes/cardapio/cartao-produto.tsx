import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import type { ProdutoPublico } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { juntarClasses } from '@/utilitarios/juntar-classes';

/** Lado da foto, em pixels, reservado antes de a imagem chegar (sem salto de layout). */
const LADO_FOTO = 112;

interface PropriedadesCartaoProduto {
  readonly produto: ProdutoPublico;
  /** A foto está na primeira dobra da tela e carrega já. */
  readonly naPrimeiraDobra: boolean;
}

/**
 * Um produto do cardápio: nome, descrição, preço e foto (RF01). Esgotado aparece marcado e
 * não tem ação de adicionar. A personalização do item disponível entra na F11.
 */
export function CartaoProduto({ produto, naPrimeiraDobra }: PropriedadesCartaoProduto) {
  const idNome = `produto-${produto.id}`;
  return (
    <article
      aria-labelledby={idNome}
      className="flex gap-4 rounded-2xl border border-borda bg-superficie p-4 shadow-sm"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 id={idNome} className="font-titulo text-lg leading-snug font-bold text-balance">
          {produto.nome}
        </h3>
        {produto.descricao && (
          <p className="line-clamp-3 text-sm leading-relaxed text-texto-suave">{produto.descricao}</p>
        )}
        <p className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <span
            className={juntarClasses(
              'font-semibold tabular-nums',
              produto.esgotado && 'text-texto-suave line-through',
            )}
          >
            {formatarCentavos(produto.preco)}
          </span>
          {produto.esgotado && (
            <span className="rounded-full bg-texto px-2.5 py-0.5 text-xs font-semibold text-fundo">
              Esgotado
            </span>
          )}
        </p>
      </div>
      {produto.fotoUrl && (
        <div className="size-28 shrink-0 overflow-hidden rounded-xl bg-borda">
          <ImagemArmazenada
            url={produto.fotoUrl}
            descricao={produto.nome}
            lado={LADO_FOTO}
            ajuste="cortada"
            carregamento={naPrimeiraDobra ? 'eager' : 'lazy'}
            className={juntarClasses(produto.esgotado && 'opacity-50 grayscale')}
          />
        </div>
      )}
    </article>
  );
}
