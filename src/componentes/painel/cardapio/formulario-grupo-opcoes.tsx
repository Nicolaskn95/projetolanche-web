'use client';

import { useId, useRef, useState } from 'react';
import type { ZodType } from 'zod';

import { type GrupoOpcoes, MAXIMO_OPCOES_POR_GRUPO } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';
import {
  camposDoRascunho,
  comOpcaoAlterada,
  comOpcaoMovida,
  comOpcaoNova,
  entradaDoRascunho,
  type GrupoRascunho,
  rascunhoDoGrupo,
  semOpcao,
} from '@/utilitarios/rascunho-grupo-opcoes';

import { CamposOpcao } from './campos-opcao';

interface OpcaoMovida {
  readonly chave: string;
  readonly deslocamento: -1 | 1;
}

interface PropriedadesFormularioGrupoOpcoes<E> {
  /** Nome do formulário para o leitor de tela. */
  readonly titulo: string;
  /** O grupo a editar; sem ele, o formulário cria um grupo novo. */
  readonly grupo?: GrupoOpcoes;
  /** Esquema de entrada da rota do contrato (criar ou atualizar). */
  readonly esquema: ZodType<E>;
  /** Chama a rota que grava o grupo, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: E) => Promise<GrupoOpcoes>;
  readonly rotuloBotao: string;
  readonly aoConcluir: (grupo: GrupoOpcoes) => void;
  readonly aoCancelar: () => void;
}

/**
 * Um grupo de opções com as opções dele, para criar ou editar. A ordem das opções na tela é a
 * ordem enviada. Valida pelo esquema do contrato antes de enviar e mostra cada erro no seu
 * campo; o mínimo e o máximo de escolhas são conferidos contra a quantidade de opções.
 */
export function FormularioGrupoOpcoes<E>({
  titulo,
  grupo,
  esquema,
  salvar,
  rotuloBotao,
  aoConcluir,
  aoCancelar,
}: PropriedadesFormularioGrupoOpcoes<E>) {
  const { chamarAutenticado } = useSessao();
  const idErroOpcoes = useId();
  const listaOpcoes = useRef<HTMLFieldSetElement>(null);
  const [rascunho, setRascunho] = useState(() => rascunhoDoGrupo(grupo));
  const [ultimaCriada, setUltimaCriada] = useState<string>();
  const [movida, setMovida] = useState<OpcaoMovida | null>(null);
  const { erros, enviando, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema,
    campos: camposDoRascunho(rascunho),
    montarEntrada: () => entradaDoRascunho(rascunho),
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });
  const erroOpcoes = erros.campos.opcoes;
  const cheio = rascunho.opcoes.length >= MAXIMO_OPCOES_POR_GRUPO;

  /** Qualquer mudança tira os erros, que são por posição e podem já não valer. */
  function mudar(novo: GrupoRascunho) {
    limparAvisos();
    setRascunho(novo);
  }

  function adicionarOpcao() {
    setUltimaCriada(`nova-${rascunho.criadas}`);
    mudar(comOpcaoNova(rascunho));
  }

  function mover(chave: string, deslocamento: -1 | 1) {
    setMovida({ chave, deslocamento });
    mudar(comOpcaoMovida(rascunho, chave, deslocamento));
  }

  function remover(chave: string) {
    mudar(semOpcao(rascunho, chave));
    listaOpcoes.current?.focus();
  }

  return (
    <form noValidate aria-label={titulo} onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-5">
      <AvisoErro mensagem={erros.geral} />
      <CampoTexto
        rotulo="Nome do grupo"
        nome="nome"
        required
        maxLength={60}
        autoComplete="off"
        autoFocus
        dica="Como o cliente vê o grupo no produto, como Adicionais ou Ponto da carne."
        value={rascunho.nome}
        onChange={(evento) => mudar({ ...rascunho, nome: evento.target.value })}
        erro={erros.campos.nome}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          rotulo="Mínimo de escolhas"
          nome="minimo"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          dica="Zero deixa o grupo opcional."
          value={rascunho.minimo}
          onChange={(evento) => mudar({ ...rascunho, minimo: evento.target.value })}
          erro={erros.campos.minimo}
        />
        <CampoTexto
          rotulo="Máximo de escolhas"
          nome="maximo"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          dica="Quantas opções o cliente pode marcar."
          value={rascunho.maximo}
          onChange={(evento) => mudar({ ...rascunho, maximo: evento.target.value })}
          erro={erros.campos.maximo}
        />
      </div>

      <fieldset
        ref={listaOpcoes}
        name="opcoes"
        tabIndex={-1}
        aria-describedby={erroOpcoes ? idErroOpcoes : undefined}
        className="flex flex-col gap-3 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto"
      >
        <legend className="mb-3 text-sm font-semibold">Opções</legend>
        {rascunho.opcoes.map((opcao, indice) => (
          <CamposOpcao
            key={opcao.chave}
            opcao={opcao}
            posicao={indice + 1}
            total={rascunho.opcoes.length}
            erros={erros.campos}
            nova={opcao.chave === ultimaCriada}
            movida={movida?.chave === opcao.chave ? movida : undefined}
            aoMudar={(mudanca) => mudar(comOpcaoAlterada(rascunho, opcao.chave, mudanca))}
            aoMover={(deslocamento) => mover(opcao.chave, deslocamento)}
            aoRemover={() => remover(opcao.chave)}
          />
        ))}
        {erroOpcoes && (
          <p id={idErroOpcoes} className="text-sm font-medium text-erro">
            {erroOpcoes}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Botao
            variante="secundario"
            disabled={cheio}
            onClick={adicionarOpcao}
            className="min-h-11 text-sm"
          >
            Adicionar opção
          </Botao>
          {cheio && (
            <p className="text-sm text-texto-suave">Até {MAXIMO_OPCOES_POR_GRUPO} opções por grupo.</p>
          )}
        </div>
      </fieldset>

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
