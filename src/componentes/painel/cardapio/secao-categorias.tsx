'use client';

import { useId, useRef, useState } from 'react';

import type { CardapioPainel, Categoria } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { useAcoesCategorias } from '@/ganchos/use-acoes-categorias';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { criarCategoria } from '@/servicos/cardapio.servico';
import { comCategoriaSalva } from '@/utilitarios/categorias-do-cardapio';

import { FormularioNomeCategoria } from './formulario-nome-categoria';
import { LinhaCategoria } from './linha-categoria';

interface PropriedadesSecaoCategorias {
  readonly categorias: readonly Categoria[];
  readonly acoes: AcoesRecurso<CardapioPainel>;
}

function SemCategorias() {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-dashed border-borda px-5 py-8 text-center">
      <p className="font-titulo text-lg font-bold">Nenhuma categoria ainda</p>
      <p className="text-texto-suave">Comece pelas seções do seu cardápio, como Lanches, Porções e Bebidas.</p>
    </div>
  );
}

/**
 * Categorias do cardápio (RF08): a lista na ordem em que o cliente vê, com as ações de cada
 * uma, e o campo para criar a próxima. Reordenar é por botões, que funcionam com toque,
 * mouse e teclado.
 */
export function SecaoCategorias({ categorias, acoes }: PropriedadesSecaoCategorias) {
  const idTitulo = useId();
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
      titulo.current?.focus();
    }
    return excluida;
  }

  return (
    <section
      aria-labelledby={idTitulo}
      className="flex flex-col gap-6 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          ref={titulo}
          id={idTitulo}
          tabIndex={-1}
          className="font-titulo text-xl font-bold tracking-tight focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto md:text-2xl"
        >
          Categorias
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">
          A ordem daqui é a ordem do cardápio. Categoria pausada some do cardápio do cliente, junto
          com os produtos dela, até você retomar.
        </p>
      </div>

      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
        {aviso.anuncio}
      </p>

      {categorias.length === 0 ? (
        <SemCategorias />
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
    </section>
  );
}
