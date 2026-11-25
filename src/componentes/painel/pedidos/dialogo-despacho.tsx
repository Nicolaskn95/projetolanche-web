'use client';

import { type FormEvent, type ReactNode, type RefObject, useId, useRef, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';
import { Girador } from '@/componentes/base/girador';
import { LinkTexto } from '@/componentes/base/link-texto';
import type { Entregador, ListaEntregadores } from '@/contratos';
import { useRecursoDaSessao } from '@/ganchos/use-recurso-da-sessao';
import { temCodigo } from '@/servicos/api/erro-api';
import { listarEntregadores } from '@/servicos/entregadores.servico';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';
import { formatarTelefone } from '@/utilitarios/formatar-contato';

const SEM_ENTREGADOR = 'sem-entregador';

interface OpcaoDespacho {
  readonly valor: string;
  readonly titulo: string;
  readonly detalhe: string;
}

interface PropriedadesDialogoDespacho {
  readonly numero: number;
  readonly ocupado: boolean;
  readonly aoConfirmar: (entregadorId: string | null, aoFalharLocal: (erro: unknown) => boolean) => Promise<boolean>;
  readonly aoFechar: () => void;
}

function resolverEscolha(selecionado: string | undefined, ativos: readonly Entregador[]): string | undefined {
  if (selecionado === undefined) {
    return ativos.length === 0 ? SEM_ENTREGADOR : undefined;
  }
  if (selecionado === SEM_ENTREGADOR || ativos.some((entregador) => entregador.id === selecionado)) {
    return selecionado;
  }
  return undefined;
}

function montarOpcoes(ativos: readonly Entregador[]): readonly OpcaoDespacho[] {
  return [
    ...ativos.map((entregador) => ({
      valor: entregador.id,
      titulo: entregador.nome,
      detalhe: formatarTelefone(entregador.whatsapp),
    })),
    {
      valor: SEM_ENTREGADOR,
      titulo: 'Sem entregador',
      detalhe: 'Despachar sem atribuir motoboy',
    },
  ];
}

function AcoesRodape({ children }: { readonly children?: ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <Botao variante="secundario" onClick={fecharFolha}>
        Voltar
      </Botao>
      {children}
    </div>
  );
}

interface PropriedadesFormularioDespacho {
  readonly ativos: readonly Entregador[];
  readonly escolhaAtual: string | undefined;
  readonly erro: string | undefined;
  readonly ocupado: boolean;
  readonly primeiroRadio: RefObject<HTMLInputElement | null>;
  readonly aoSelecionar: (valor: string) => void;
  readonly aoEnviar: (evento: FormEvent<HTMLFormElement>) => void;
}

function FormularioDespacho({
  ativos,
  escolhaAtual,
  erro,
  ocupado,
  primeiroRadio,
  aoSelecionar,
  aoEnviar,
}: PropriedadesFormularioDespacho) {
  const opcoes = montarOpcoes(ativos);
  return (
    <form noValidate onSubmit={aoEnviar} className="flex flex-col gap-5">
      <AvisoErro mensagem={erro} />
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1 text-sm font-semibold text-texto">Entregador</legend>
        {opcoes.map((opcao, indice) => (
          <label
            key={opcao.valor}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-borda bg-superficie px-4 py-3 transition-colors hover:border-texto-suave has-checked:border-texto has-checked:bg-borda/25 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto"
          >
            <input
              ref={indice === 0 ? primeiroRadio : undefined}
              type="radio"
              name="entregador"
              value={opcao.valor}
              checked={escolhaAtual === opcao.valor}
              autoFocus={indice === 0}
              onChange={() => aoSelecionar(opcao.valor)}
              className="size-5 shrink-0 accent-texto focus-visible:outline-none"
            />
            <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="font-semibold break-words">{opcao.titulo}</span>
              <span className="text-sm tabular-nums text-texto-suave">{opcao.detalhe}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {ativos.length === 0 && (
        <p className="rounded-xl border border-dashed border-borda px-4 py-3 text-sm text-texto-suave">
          Nenhum entregador ativo cadastrado.{' '}
          <LinkTexto href="/painel/entregadores">Gerenciar entregadores</LinkTexto>
        </p>
      )}
      <AcoesRodape>
        <Botao type="submit" textoCarregando={ocupado ? 'Despachando…' : undefined}>
          Confirmar despacho
        </Botao>
      </AcoesRodape>
    </form>
  );
}

/**
 * Escolha do entregador ao despachar um pedido de Delivery (RF28): lista os ativos lidos ao
 * abrir e a opção "Sem entregador". Se `ENTREGADOR_INATIVO` ou `ENTREGADOR_NAO_ENCONTRADO`
 * acontecer no envio, exibe a mensagem, relê a lista e mantém a escolha aberta.
 */
export function DialogoDespacho({ numero, ocupado, aoConfirmar, aoFechar }: PropriedadesDialogoDespacho) {
  const idTitulo = useId();
  const { estado, tentarDeNovo, acoes } = useRecursoDaSessao(listarEntregadores);
  const [selecionado, setSelecionado] = useState<string | undefined>(undefined);
  const [erroLocal, setErroLocal] = useState<string | undefined>(undefined);
  const primeiroRadio = useRef<HTMLInputElement>(null);

  function aoSelecionar(valor: string) {
    setSelecionado(valor);
    setErroLocal(undefined);
  }

  function tratarErro(erro: unknown): boolean {
    if (temCodigo(erro, 'TRANSICAO_STATUS_INVALIDA')) {
      aoFechar();
      return false;
    }
    setErroLocal(mensagemDoErro(erro));
    if (temCodigo(erro, 'ENTREGADOR_INATIVO') || temCodigo(erro, 'ENTREGADOR_NAO_ENCONTRADO')) {
      acoes.recarregar();
    }
    return true;
  }

  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <div className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-1.5">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            Despachar o pedido #{numero}
          </h2>
          <p className="text-sm leading-relaxed text-texto-suave">
            Escolha quem vai entregar o pedido ou despache sem entregador.
          </p>
        </div>
        <ConteudoDespacho
          estado={estado}
          tentarDeNovo={tentarDeNovo}
          selecionado={selecionado}
          erroLocal={erroLocal}
          ocupado={ocupado}
          primeiroRadio={primeiroRadio}
          aoSelecionar={aoSelecionar}
          aoEnviar={(entregadorId) => {
            setErroLocal(undefined);
            return aoConfirmar(entregadorId, tratarErro);
          }}
          aoExigirEscolha={() => {
            setErroLocal('Escolha um entregador ou selecione "Sem entregador".');
            primeiroRadio.current!.focus();
          }}
        />
      </div>
    </Folha>
  );
}

interface PropriedadesConteudoDespacho {
  readonly estado: ReturnType<typeof useRecursoDaSessao<ListaEntregadores>>['estado'];
  readonly tentarDeNovo: () => void;
  readonly selecionado: string | undefined;
  readonly erroLocal: string | undefined;
  readonly ocupado: boolean;
  readonly primeiroRadio: RefObject<HTMLInputElement | null>;
  readonly aoSelecionar: (valor: string) => void;
  readonly aoEnviar: (entregadorId: string | null) => Promise<boolean>;
  readonly aoExigirEscolha: () => void;
}

function ConteudoDespacho({
  estado,
  tentarDeNovo,
  selecionado,
  erroLocal,
  ocupado,
  primeiroRadio,
  aoSelecionar,
  aoEnviar,
  aoExigirEscolha,
}: PropriedadesConteudoDespacho) {
  if (estado.situacao === 'carregando') {
    return (
      <>
        <p role="status" className="flex items-center gap-3 text-sm text-texto-suave">
          <Girador />
          Carregando os entregadores…
        </p>
        <AcoesRodape />
      </>
    );
  }
  if (estado.situacao === 'falhou') {
    return (
      <>
        <AvisoErro mensagem={estado.mensagem} />
        <AcoesRodape>
          <Botao onClick={tentarDeNovo}>Tentar de novo</Botao>
        </AcoesRodape>
      </>
    );
  }
  const ativos = estado.valor.entregadores.filter((entregador) => entregador.ativo);
  const escolhaAtual = resolverEscolha(selecionado, ativos);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (escolhaAtual === undefined) {
      aoExigirEscolha();
      return;
    }
    void aoEnviar(escolhaAtual === SEM_ENTREGADOR ? null : escolhaAtual);
  }

  return (
    <FormularioDespacho
      ativos={ativos}
      escolhaAtual={escolhaAtual}
      erro={erroLocal}
      ocupado={ocupado}
      primeiroRadio={primeiroRadio}
      aoSelecionar={aoSelecionar}
      aoEnviar={enviar}
    />
  );
}
