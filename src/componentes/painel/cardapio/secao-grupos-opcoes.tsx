'use client';

import { useRef, useState } from 'react';

import { type CardapioPainel, criarGrupoOpcoesEntradaSchema, type GrupoOpcoes } from '@/contratos';
import { useAcoesGrupos } from '@/ganchos/use-acoes-grupos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { criarGrupoOpcoes } from '@/servicos/cardapio.servico';
import { comGrupoSalvo } from '@/utilitarios/grupos-do-cardapio';

import { BotaoLinha } from './botao-linha';
import { CartaoGrupoOpcoes } from './cartao-grupo-opcoes';
import { FormularioGrupoOpcoes } from './formulario-grupo-opcoes';
import { ListaVazia, SecaoCardapio } from './secao-cardapio';

interface PropriedadesSecaoGruposOpcoes {
  readonly gruposOpcoes: readonly GrupoOpcoes[];
  readonly acoes: AcoesRecurso<CardapioPainel>;
}

/**
 * Grupos de opções do cardápio (RF08): adicionais e variações que a loja liga aos produtos.
 * Cada grupo mostra as opções, com o botão de esgotar; o grupo em si não tem pausa
 * (dúvida 1 da seção 12.2 do ARQUITETURA.md): pausar é esgotar as opções dele.
 */
export function SecaoGruposOpcoes({ gruposOpcoes, acoes }: PropriedadesSecaoGruposOpcoes) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [criando, setCriando] = useState(false);
  const { marcar, refDeVolta } = useFocoDeVolta<'novo'>();
  const { ocupado, aviso, alternarEsgotada, excluir, anunciar } = useAcoesGrupos(acoes);

  function guardar(grupo: GrupoOpcoes) {
    acoes.atualizar((cardapio) => comGrupoSalvo(cardapio, grupo));
  }

  function fecharCriacao() {
    marcar('novo');
    setCriando(false);
  }

  async function aoExcluir(grupo: GrupoOpcoes) {
    const excluido = await excluir(grupo);
    if (excluido) {
      titulo.current!.focus();
    }
    return excluido;
  }

  return (
    <SecaoCardapio
      titulo="Grupos de opções"
      descricao="Adicionais e variações que você liga aos produtos. Uma mudança aqui vale em todos os produtos que usam o grupo. Para pausar um grupo inteiro, esgote as opções dele."
      aviso={aviso}
      refTitulo={titulo}
    >
      {gruposOpcoes.length === 0 ? (
        <ListaVazia
          titulo="Nenhum grupo de opções ainda"
          texto="Crie grupos como Adicionais ou Ponto da carne para o cliente montar o pedido do jeito dele."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {gruposOpcoes.map((grupo) => (
            <CartaoGrupoOpcoes
              key={grupo.id}
              grupo={grupo}
              ocupado={ocupado}
              aoSalvar={(salvo) => {
                guardar(salvo);
                anunciar(`Grupo salvo: ${salvo.nome}.`);
              }}
              aoAlternarEsgotada={(alvo, opcao) => void alternarEsgotada(alvo, opcao)}
              aoExcluir={aoExcluir}
            />
          ))}
        </ul>
      )}

      <div className="border-t border-borda pt-6">
        {criando ? (
          <div className="rounded-xl border border-texto/40 p-4 md:p-6">
            <FormularioGrupoOpcoes
              titulo="Novo grupo de opções"
              esquema={criarGrupoOpcoesEntradaSchema}
              salvar={criarGrupoOpcoes}
              rotuloBotao="Criar grupo"
              aoConcluir={(novo) => {
                guardar(novo);
                anunciar(`${novo.nome} foi criado.`);
                fecharCriacao();
              }}
              aoCancelar={fecharCriacao}
            />
          </div>
        ) : (
          <BotaoLinha ref={refDeVolta('novo')} travado={ocupado} onClick={() => setCriando(true)} className="min-h-12 px-5">
            Novo grupo de opções
          </BotaoLinha>
        )}
      </div>
    </SecaoCardapio>
  );
}
