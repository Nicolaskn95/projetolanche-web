'use client';

import { useState } from 'react';

import type { Categoria, GrupoOpcoes, Produto, SalvarProdutoEntrada } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoSelecao } from '@/componentes/base/campo-selecao';
import { CampoDinheiro } from '@/componentes/base/campo-mascarado';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { CampoTextoLongo } from '@/componentes/base/campo-texto-longo';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';
import {
  CAMPOS_DO_PRODUTO,
  entradaDoProduto,
  esquemaDoProduto,
  type ProdutoRascunho,
  rascunhoDoProduto,
} from '@/utilitarios/rascunho-produto';

import { GruposDoProduto } from './grupos-do-produto';

/** O que o formulário oferece para escolher: as categorias e os grupos de opções da loja. */
/** O limite da rota (`salvarProdutoEntradaSchema`). */
const MAXIMO_DESCRICAO = 500;

export interface PropriedadesListasDoProduto {
  readonly categorias: readonly Categoria[];
  readonly gruposOpcoes: readonly GrupoOpcoes[];
}

interface PropriedadesFormularioProduto extends PropriedadesListasDoProduto {
  /** Nome do formulário para o leitor de tela. */
  readonly titulo: string;
  /** O produto a editar; sem ele, o formulário cria um produto novo. */
  readonly produto?: Produto;
  /** A categoria já escolhida ao abrir. */
  readonly categoriaId: string;
  /** Chama a rota que grava o produto (criar ou atualizar), com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarProdutoEntrada) => Promise<Produto>;
  readonly rotuloBotao: string;
  readonly aoConcluir: (produto: Produto) => void;
  readonly aoCancelar: () => void;
}

/**
 * O produto para criar ou editar: categoria, nome, descrição, preço em reais e os grupos de
 * opções na ordem escolhida. Valida pelo esquema do contrato antes de enviar e mostra cada
 * erro no seu campo. A foto tem rota própria e fica fora deste formulário.
 */
export function FormularioProduto({
  titulo,
  produto,
  categoriaId,
  categorias,
  gruposOpcoes,
  salvar,
  rotuloBotao,
  aoConcluir,
  aoCancelar,
}: PropriedadesFormularioProduto) {
  const { chamarAutenticado } = useSessao();
  const [rascunho, setRascunho] = useState(() => rascunhoDoProduto(categoriaId, produto));
  const { erros, enviando, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: esquemaDoProduto,
    campos: CAMPOS_DO_PRODUTO,
    montarEntrada: () => entradaDoProduto(rascunho, gruposOpcoes),
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  function mudar(novo: ProdutoRascunho) {
    limparAvisos();
    setRascunho(novo);
  }

  return (
    <form noValidate aria-label={titulo} onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-5">
      <AvisoErro mensagem={erros.geral} />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem]">
        <CampoTexto
          rotulo="Nome do produto"
          nome="nome"
          required
          maxLength={80}
          autoComplete="off"
          autoFocus
          value={rascunho.nome}
          onChange={(evento) => mudar({ ...rascunho, nome: evento.target.value })}
          erro={erros.campos.nome}
        />
        <CampoDinheiro
          rotulo="Preço (R$)"
          nome="preco"
          required
          valor={rascunho.preco}
          aoMudar={(texto) => mudar({ ...rascunho, preco: texto })}
          erro={erros.campos.preco}
        />
      </div>
      <CampoTextoLongo
        rotulo="Descrição"
        nome="descricao"
        maxLength={MAXIMO_DESCRICAO}
        contador={`${rascunho.descricao.length} de ${MAXIMO_DESCRICAO} caracteres`}
        dica="Opcional. O que vem no produto, como o cliente lê no cardápio."
        value={rascunho.descricao}
        onChange={(evento) => mudar({ ...rascunho, descricao: evento.target.value })}
        erro={erros.campos.descricao}
      />
      <CampoSelecao
        rotulo="Categoria"
        nome="categoriaId"
        dica={produto ? 'Mudando de categoria, o produto vai para o fim da nova.' : undefined}
        value={rascunho.categoriaId}
        onChange={(evento) => mudar({ ...rascunho, categoriaId: evento.target.value })}
        erro={erros.campos.categoriaId}
        className="md:max-w-sm"
      >
        {categorias.map((categoria) => (
          <option key={categoria.id} value={categoria.id}>
            {categoria.nome}
          </option>
        ))}
      </CampoSelecao>

      <GruposDoProduto rascunho={rascunho} gruposOpcoes={gruposOpcoes} erro={erros.campos.gruposOpcoesIds} aoMudar={mudar} />

      <div className="flex flex-wrap gap-2 border-t border-borda pt-5">
        <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined}>
          {rotuloBotao}
        </Botao>
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
