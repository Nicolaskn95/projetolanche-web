'use client';

import { useId, useRef, useState } from 'react';

import type { CardapioPainel, Categoria, Produto } from '@/contratos';
import { useAcoesProdutos } from '@/ganchos/use-acoes-produtos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { criarProduto } from '@/servicos/cardapio.servico';
import { nomesDosGruposDoProduto, produtosDaCategoria } from '@/utilitarios/produtos-do-cardapio';

import { BotaoLinha } from './botao-linha';
import { CartaoProduto } from './cartao-produto';
import { FormularioProduto } from './formulario-produto';
import { MarcaDeEstado } from './marca-de-estado';
import { ListaVazia, SecaoCardapio } from './secao-cardapio';

interface PropriedadesSecaoProdutos {
  readonly cardapio: CardapioPainel;
  readonly acoes: AcoesRecurso<CardapioPainel>;
}

type AcoesDaSecao = ReturnType<typeof useAcoesProdutos>;

interface PropriedadesProdutosDaCategoria {
  readonly categoria: Categoria;
  readonly cardapio: CardapioPainel;
  readonly acoesDaSecao: AcoesDaSecao;
  readonly aoExcluir: (produto: Produto) => Promise<boolean>;
  /** O último produto salvo pela edição, se houver. */
  readonly ultimoEditado?: string;
  readonly aoEditar: (produto: Produto) => void;
}

/** Uma categoria com os seus produtos, na ordem do cardápio, e o botão de criar o próximo. */
function ProdutosDaCategoria({
  categoria,
  cardapio,
  acoesDaSecao,
  aoExcluir,
  ultimoEditado,
  aoEditar,
}: PropriedadesProdutosDaCategoria) {
  const idTitulo = useId();
  const [criando, setCriando] = useState(false);
  const { marcar, refDeVolta } = useFocoDeVolta<'novo'>();
  const { ocupado, movido, guardar, alternarEsgotado, mover, anunciar } = acoesDaSecao;
  const produtos = produtosDaCategoria(cardapio.produtos, categoria.id);
  const listas = { categorias: cardapio.categorias, gruposOpcoes: cardapio.gruposOpcoes };

  function fecharCriacao() {
    marcar('novo');
    setCriando(false);
  }

  return (
    <div role="group" aria-labelledby={idTitulo} className="flex flex-col gap-3 border-t border-borda pt-5 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 id={idTitulo} className="font-titulo text-lg font-bold break-words">
          {categoria.nome}
        </h3>
        {!categoria.ativa && <MarcaDeEstado>Pausada</MarcaDeEstado>}
      </div>

      {produtos.length === 0 ? (
        <p className="text-sm text-texto-suave">Nenhum produto em {categoria.nome} ainda.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {produtos.map((produto, indice) => (
            <CartaoProduto
              key={produto.id}
              produto={produto}
              nomesDosGrupos={nomesDosGruposDoProduto(produto, cardapio.gruposOpcoes)}
              posicao={indice + 1}
              total={produtos.length}
              ocupado={ocupado}
              movido={movido?.produtoId === produto.id ? movido : undefined}
              acabouDeSerEditado={ultimoEditado === produto.id}
              {...listas}
              aoSalvar={aoEditar}
              aoMudarFoto={guardar}
              aoAlternarEsgotado={(alvo) => void alternarEsgotado(alvo)}
              aoMover={(alvo, deslocamento) => void mover(alvo, categoria.nome, deslocamento)}
              aoExcluir={aoExcluir}
            />
          ))}
        </ol>
      )}

      {criando ? (
        <div className="flex flex-col gap-4 rounded-xl border border-texto/40 p-4 md:p-6">
          <p className="text-sm text-texto-suave">Depois de criar o produto, use Editar para enviar a foto.</p>
          <FormularioProduto
            titulo={`Novo produto em ${categoria.nome}`}
            categoriaId={categoria.id}
            {...listas}
            salvar={criarProduto}
            rotuloBotao="Criar produto"
            aoConcluir={(novo) => {
              guardar(novo);
              const destino = cardapio.categorias.find((item) => item.id === novo.categoriaId);
              anunciar(`${novo.nome} entrou no fim de ${destino?.nome ?? categoria.nome}.`);
              fecharCriacao();
            }}
            aoCancelar={fecharCriacao}
          />
        </div>
      ) : (
        <BotaoLinha
          ref={refDeVolta('novo')}
          travado={ocupado}
          onClick={() => setCriando(true)}
          className="min-h-12 self-start px-5"
        >
          Novo produto em {categoria.nome}
        </BotaoLinha>
      )}
    </div>
  );
}

/**
 * Produtos do cardápio (RF08), dentro de cada categoria e na ordem em que o cliente os vê.
 * Reordenar é por botões, que funcionam com toque, mouse e teclado, e só dentro da categoria.
 */
export function SecaoProdutos({ cardapio, acoes }: PropriedadesSecaoProdutos) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const acoesDaSecao = useAcoesProdutos(cardapio, acoes);
  const [ultimoEditado, setUltimoEditado] = useState<string>();

  function aoEditar(salvo: Produto) {
    acoesDaSecao.guardar(salvo);
    acoesDaSecao.anunciar(`Produto salvo: ${salvo.nome}.`);
    setUltimoEditado(salvo.id);
  }

  async function aoExcluir(produto: Produto) {
    const excluido = await acoesDaSecao.excluir(produto);
    if (excluido) {
      titulo.current?.focus();
    }
    return excluido;
  }

  return (
    <SecaoCardapio
      titulo="Produtos"
      descricao="Cada categoria com os seus produtos, na ordem do cardápio. Produto esgotado continua no cardápio do cliente, marcado como indisponível, até você repor."
      aviso={acoesDaSecao.aviso}
      refTitulo={titulo}
    >
      {cardapio.categorias.length === 0 ? (
        <ListaVazia
          titulo="Crie uma categoria primeiro"
          texto="Os produtos ficam dentro das categorias, como Lanches ou Bebidas."
        />
      ) : (
        cardapio.categorias.map((categoria) => (
          <ProdutosDaCategoria
            key={categoria.id}
            categoria={categoria}
            cardapio={cardapio}
            acoesDaSecao={acoesDaSecao}
            aoExcluir={aoExcluir}
            ultimoEditado={ultimoEditado}
            aoEditar={aoEditar}
          />
        ))
      )}
    </SecaoCardapio>
  );
}
