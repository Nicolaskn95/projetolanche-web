'use client';

import { useState } from 'react';

import type { Produto } from '@/contratos';
import type { ProdutoMovido } from '@/ganchos/use-acoes-produtos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import { atualizarProduto } from '@/servicos/cardapio.servico';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { IconeImagem } from '../imagem/icone-imagem';
import { BotaoLinha } from './botao-linha';
import { BotoesDeOrdem } from './botoes-de-ordem';
import { ConfirmacaoExclusao } from './confirmacao-exclusao';
import { FotoDoProduto } from './foto-do-produto';
import { FormularioProduto, type PropriedadesListasDoProduto } from './formulario-produto';
import { MarcaDeEstado } from './marca-de-estado';

type Modo = 'vendo' | 'editando' | 'confirmando';

/** O botão que recebe o foco quando o cartão volta a mostrar o produto. */
type BotaoDeVolta = 'editar' | 'excluir';

export interface PropriedadesCartaoProduto extends PropriedadesListasDoProduto {
  readonly produto: Produto;
  /** Nomes dos grupos de opções do produto, na ordem dele. */
  readonly nomesDosGrupos: readonly string[];
  /** Posição na categoria, começando em 1, e o total de produtos dela. */
  readonly posicao: number;
  readonly total: number;
  /** Outra ação da seção está em andamento. */
  readonly ocupado: boolean;
  /** Presente quando este produto acabou de ser movido. */
  readonly movido?: ProdutoMovido;
  /**
   * O produto acabou de ser salvo pela edição. Mudando de categoria, o cartão nasce de novo
   * na outra lista, e o foco precisa voltar ao "Editar" dele lá.
   */
  readonly acabouDeSerEditado: boolean;
  readonly aoSalvar: (produto: Produto) => void;
  /** A foto mudou na edição: guarda o produto sem fechar o formulário. */
  readonly aoMudarFoto: (produto: Produto) => void;
  readonly aoAlternarEsgotado: (produto: Produto) => void;
  readonly aoMover: (produto: Produto, deslocamento: -1 | 1) => void;
  /** Resolve com `true` se o produto foi excluído. */
  readonly aoExcluir: (produto: Produto) => Promise<boolean>;
}

/** A foto pequena do produto, ou o ícone de imagem quando ele ainda não tem foto. */
function MiniaturaProduto({ nome, fotoUrl }: Pick<Produto, 'nome' | 'fotoUrl'>) {
  return (
    <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-borda bg-fundo">
      {fotoUrl === null ? (
        <>
          <IconeImagem className="size-6" />
          <span className="sr-only">Sem foto</span>
        </>
      ) : (
        <ImagemArmazenada url={fotoUrl} descricao={`Foto de ${nome}`} lado={64} ajuste="cortada" />
      )}
    </div>
  );
}

/** Nome, preço, descrição e grupos: o que o cliente vai ler sobre o produto. */
function ResumoProduto({ produto, nomesDosGrupos }: Pick<PropriedadesCartaoProduto, 'produto' | 'nomesDosGrupos'>) {
  const { nome, descricao, preco, esgotado } = produto;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className={juntarClasses('font-titulo text-lg font-bold break-words', esgotado && 'text-texto-suave line-through')}>
            {nome}
          </span>
          {esgotado && <MarcaDeEstado>Esgotado</MarcaDeEstado>}
        </p>
        <span className="font-titulo text-lg font-bold tabular-nums">{formatarCentavos(preco)}</span>
      </div>
      {descricao && <p className="line-clamp-2 max-w-prose text-sm text-texto-suave">{descricao}</p>}
      {nomesDosGrupos.length > 0 && (
        <ul aria-label="Grupos de opções" className="flex flex-wrap gap-1.5">
          {nomesDosGrupos.map((nomeGrupo) => (
            <li key={nomeGrupo} className="rounded-md bg-fundo px-2 py-0.5 text-xs font-semibold">
              {nomeGrupo}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Um produto na lista da categoria: o resumo e as ações. Editar e excluir acontecem no
 * próprio cartão; ao voltar, o foco volta ao botão que os abriu.
 */
export function CartaoProduto({
  produto,
  nomesDosGrupos,
  posicao,
  total,
  ocupado,
  movido,
  acabouDeSerEditado,
  aoSalvar,
  aoMudarFoto,
  aoAlternarEsgotado,
  aoMover,
  aoExcluir,
  ...listas
}: PropriedadesCartaoProduto) {
  const [modo, setModo] = useState<Modo>('vendo');
  const { marcar, refDeVolta } = useFocoDeVolta<BotaoDeVolta>(acabouDeSerEditado ? 'editar' : null);
  const { nome, esgotado } = produto;
  const acaoEsgotado = esgotado ? 'Repor' : 'Esgotar';

  function voltar(botao: BotaoDeVolta) {
    marcar(botao);
    setModo('vendo');
  }

  async function confirmarExclusao() {
    if (!(await aoExcluir(produto))) {
      voltar('excluir');
    }
  }

  if (modo === 'editando') {
    return (
      <li aria-label={nome} data-produto="" className="flex flex-col gap-5 rounded-xl border border-texto/40 bg-superficie p-4 md:p-6">
        <FotoDoProduto produto={produto} aoMudar={aoMudarFoto} />
        <FormularioProduto
          titulo={`Editar ${nome}`}
          produto={produto}
          categoriaId={produto.categoriaId}
          {...listas}
          salvar={(token, entrada) => atualizarProduto(token, produto.id, entrada)}
          rotuloBotao="Salvar produto"
          aoConcluir={(salvo) => {
            aoSalvar(salvo);
            voltar('editar');
          }}
          aoCancelar={() => voltar('editar')}
        />
      </li>
    );
  }

  return (
    <li
      aria-label={nome}
      data-produto=""
      className={juntarClasses(
        'flex flex-col gap-4 rounded-xl border p-4 md:flex-row md:items-start md:gap-6 md:p-5',
        esgotado ? 'border-dashed border-texto-suave/60 bg-fundo' : 'border-borda bg-superficie',
      )}
    >
      <div className="flex min-w-0 flex-1 gap-4">
        <MiniaturaProduto nome={nome} fotoUrl={produto.fotoUrl} />
        <ResumoProduto produto={produto} nomesDosGrupos={nomesDosGrupos} />
      </div>

      {modo === 'confirmando' ? (
        <ConfirmacaoExclusao
          pergunta="Excluir este produto?"
          ocupado={ocupado}
          aoConfirmar={() => void confirmarExclusao()}
          aoCancelar={() => voltar('excluir')}
          className="md:max-w-xs md:justify-end"
        />
      ) : (
        <div className="grid shrink-0 grid-cols-[auto_auto_1fr_1fr_1fr] gap-2 md:flex">
          <BotoesDeOrdem
            nome={nome}
            posicao={posicao}
            total={total}
            ocupado={ocupado}
            movida={movido}
            aoMover={(deslocamento) => aoMover(produto, deslocamento)}
          />
          <BotaoLinha
            ref={refDeVolta('editar')}
            travado={ocupado}
            aria-label={`Editar ${nome}`}
            onClick={() => setModo('editando')}
          >
            Editar
          </BotaoLinha>
          <BotaoLinha travado={ocupado} aria-label={`${acaoEsgotado} ${nome}`} onClick={() => aoAlternarEsgotado(produto)}>
            {acaoEsgotado}
          </BotaoLinha>
          <BotaoLinha
            ref={refDeVolta('excluir')}
            travado={ocupado}
            aria-label={`Excluir ${nome}`}
            onClick={() => setModo('confirmando')}
          >
            Excluir
          </BotaoLinha>
        </div>
      )}
    </li>
  );
}
