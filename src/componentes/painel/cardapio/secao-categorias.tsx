'use client';

import { useRef, useState } from 'react';

import type { CardapioPainel, Categoria } from '@/contratos';
import { useAcoesCategorias } from '@/ganchos/use-acoes-categorias';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { criarCategoria } from '@/servicos/cardapio.servico';
import { comCategoriaSalva } from '@/utilitarios/categorias-do-cardapio';

import { FormularioNomeCategoria } from './formulario-nome-categoria';
import { LinhaCategoria } from './linha-categoria';
import { ListaVazia, SecaoCardapio } from './secao-cardapio';

interface PropriedadesSecaoCategorias {
  readonly categorias: readonly Categoria[];
  readonly acoes: AcoesRecurso<CardapioPainel>;
}

/**
 * Categorias do cardápio (RF08): a lista na ordem em que o cliente vê, com as ações de cada
 * uma, e o campo para criar a próxima. Reordenar é por botões, que funcionam com toque,
 * mouse e teclado.
 */
export function SecaoCategorias({ categorias, acoes }: PropriedadesSecaoCategorias) {
  const titulo = useRef<HTMLHeadingElement>(null);
  // Cada criação troca o formulário por um novo, vazio e com o foco, pronto para a próxima.
  const [criadas, setCriadas] = useState(0);
  const { ocupado, aviso, movida, alternarAtiva, excluir, mover, anunciar } = useAcoesCategorias(categorias, acoes);

  function guardar(categoria: Categoria) {
    acoes.atualizar((cardapio) => comCategoriaSalva(cardapio, categoria));
  }

  async function aoExcluir(categoria: Categoria) {
    const excluida = await excluir(categoria);
    if (excluida) {
      titulo.current!.focus();
    }
    return excluida;
  }

  return (
    <SecaoCardapio
      titulo="Categorias"
      descricao="A ordem daqui é a ordem do cardápio. Categoria pausada some do cardápio do cliente, junto com os produtos dela, até você retomar."
      aviso={aviso}
      refTitulo={titulo}
    >
      {categorias.length === 0 ? (
        <ListaVazia
          titulo="Nenhuma categoria ainda"
          texto="Comece pelas seções do seu cardápio, como Lanches, Porções e Bebidas."
        />
      ) : (
        <ol className="flex flex-col gap-2">
          {categorias.map((categoria, indice) => (
            <LinhaCategoria
              key={categoria.id}
              categoria={categoria}
              posicao={indice + 1}
              total={categorias.length}
              ocupado={ocupado}
              movida={movida?.categoriaId === categoria.id ? movida : undefined}
              aoRenomear={(salva) => {
                guardar(salva);
                anunciar(`Nome salvo: ${salva.nome}.`);
              }}
              aoAlternarAtiva={(alvo) => void alternarAtiva(alvo)}
              aoMover={(alvo, deslocamento) => void mover(alvo, deslocamento)}
              aoExcluir={aoExcluir}
            />
          ))}
        </ol>
      )}

      <div className="border-t border-borda pt-6">
        <FormularioNomeCategoria
          key={criadas}
          focarAoAbrir={criadas > 0}
          rotulo="Nova categoria"
          rotuloBotao="Adicionar categoria"
          salvar={criarCategoria}
          aoConcluir={(nova) => {
            guardar(nova);
            setCriadas((quantidade) => quantidade + 1);
            anunciar(`${nova.nome} entrou no fim do cardápio.`);
          }}
        />
      </div>
    </SecaoCardapio>
  );
}
