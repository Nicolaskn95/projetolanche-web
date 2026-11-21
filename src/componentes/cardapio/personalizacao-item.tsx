'use client';

import { useCallback, useRef, useState } from 'react';

import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import type { GrupoOpcoesPublico, OpcaoPublica, ProdutoPublico } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { juntarClasses } from '@/utilitarios/juntar-classes';
import {
  SEM_ESCOLHAS,
  alternarOpcao,
  escolhidasNoGrupo,
  grupoNoLimite,
  gruposPendentes,
  precoDoItem,
  regraDoGrupo,
  type Escolhas,
} from '@/utilitarios/personalizacao-item';

import { AvisoLojaIndisponivel, type DisponibilidadeLoja } from './aviso-loja-indisponivel';

/** Largura da foto no topo da personalização; o back-end grava até 800 px. */
const LADO_FOTO = 800;

interface PropriedadesPersonalizacaoItem {
  readonly produto: ProdutoPublico;
  /** Sem receber pedidos, mostra o aviso da loja; "Adicionar" continua habilitado (decisão 4 da etapa 1). */
  readonly disponibilidade: DisponibilidadeLoja;
  /** A personalização foi fechada, por qualquer caminho (botões, fundo ou Esc). */
  readonly aoFechar: () => void;
}

/**
 * Personalização do item (RF02): os grupos de opções do produto, com o preço recalculado a
 * cada escolha. Abre como modal nativo (`showModal`), que prende o foco, fecha com Esc e
 * devolve o foco ao produto. No celular é uma folha que sobe do pé da tela.
 *
 * Sem carrinho nesta etapa (dúvida 11 da seção 12.2): "Adicionar" só fecha, sem guardar nada.
 */
export function PersonalizacaoItem({ produto, disponibilidade, aoFechar }: PropriedadesPersonalizacaoItem) {
  const [escolhas, setEscolhas] = useState<Escolhas>(SEM_ESCOLHAS);
  const refFechar = useRef(() => {});
  const abrirComoModal = useCallback((dialogo: HTMLDialogElement | null) => {
    if (!dialogo) return;
    refFechar.current = () => dialogo.close();
    dialogo.showModal();
  }, []);
  const fechar = () => refFechar.current();

  const idTitulo = `personalizar-${produto.id}`;
  const idPendencia = `pendencia-${produto.id}`;
  const pendentes = gruposPendentes(produto, escolhas);

  return (
    <dialog
      ref={abrirComoModal}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(evento) => evento.target === evento.currentTarget && fechar()}
      className="folha-personalizacao mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl overflow-hidden rounded-t-3xl bg-superficie text-texto shadow-xl backdrop:bg-black/60 md:my-auto md:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="relative overflow-y-auto overscroll-contain">
          <button
            type="button"
            aria-label="Fechar"
            onClick={fechar}
            className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-superficie text-2xl leading-none shadow-md hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto active:bg-borda"
          >
            <span aria-hidden>×</span>
          </button>
          {produto.fotoUrl && (
            <div className="aspect-[4/3] w-full bg-borda">
              <ImagemArmazenada url={produto.fotoUrl} descricao="" lado={LADO_FOTO} ajuste="cortada" carregamento="eager" />
            </div>
          )}
          <header className="flex flex-col gap-2 px-5 pt-6 pr-16 pb-4">
            <h2 id={idTitulo} className="font-titulo text-2xl leading-tight font-extrabold tracking-tight text-balance">
              {produto.nome}
            </h2>
            {produto.descricao && <p className="leading-relaxed text-texto-suave">{produto.descricao}</p>}
            <p className="font-semibold tabular-nums">{formatarCentavos(produto.preco)}</p>
          </header>
          <div className="flex flex-col gap-2 pb-4">
            {produto.gruposOpcoes.map((grupo) => (
              <GrupoDeOpcoes
                key={grupo.id}
                grupo={grupo}
                escolhas={escolhas}
                aoTocar={(opcao) => setEscolhas((atuais) => alternarOpcao(atuais, grupo, opcao))}
              />
            ))}
          </div>
        </div>
        <footer className="flex flex-col gap-3 border-t border-borda bg-superficie px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <AvisoLojaIndisponivel disponibilidade={disponibilidade} />
          {pendentes.length > 0 && (
            <p id={idPendencia} className="text-sm text-texto-suave">
              Falta escolher: {pendentes.map((grupo) => grupo.nome).join(', ')}.
            </p>
          )}
          <div className="flex items-center gap-4">
            <p className="flex flex-col">
              <span id={`total-${produto.id}`} className="text-sm text-texto-suave">
                Total do item
              </span>
              <output aria-labelledby={`total-${produto.id}`} aria-live="polite" className="font-titulo text-xl font-extrabold tabular-nums">
                {formatarCentavos(precoDoItem(produto, escolhas))}
              </output>
            </p>
            <button
              type="button"
              disabled={pendentes.length > 0}
              aria-describedby={pendentes.length > 0 ? idPendencia : undefined}
              onClick={fechar}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-principal px-6 text-base font-bold text-principal-contraste shadow-sm transition hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto active:brightness-90 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:hover:brightness-100"
            >
              Adicionar
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}

interface PropriedadesGrupoDeOpcoes {
  readonly grupo: GrupoOpcoesPublico;
  readonly escolhas: Escolhas;
  readonly aoTocar: (opcao: OpcaoPublica) => void;
}

/**
 * Um grupo de opções. Obrigatório de uma escolha só vira botões de rádio; os demais, caixas
 * de marcar (o opcional de uma escolha troca a escolha e também deixa desmarcar).
 */
function GrupoDeOpcoes({ grupo, escolhas, aoTocar }: PropriedadesGrupoDeOpcoes) {
  const marcadas = escolhidasNoGrupo(escolhas, grupo);
  const noLimite = grupoNoLimite(grupo, escolhas);
  const tipo = grupo.minimo === 1 && grupo.maximo === 1 ? 'radio' : 'checkbox';
  return (
    <fieldset className="flex flex-col">
      <legend className="flex w-full items-center gap-3 bg-fundo px-5 py-3">
        <span className="flex flex-1 flex-col">
          <span className="font-titulo text-lg font-bold">{grupo.nome}</span>{' '}
          <span className="text-sm text-texto-suave">{regraDoGrupo(grupo)}</span>
        </span>{' '}
        {grupo.minimo > 0 && <SituacaoGrupo pronto={marcadas.length >= grupo.minimo} />}
      </legend>
      <ul className="flex flex-col divide-y divide-borda">
        {grupo.opcoes.map((opcao) => {
          const marcada = marcadas.includes(opcao.id);
          return (
            <li key={opcao.id}>
              <LinhaOpcao
                opcao={opcao}
                tipo={tipo}
                nomeDoCampo={grupo.id}
                marcada={marcada}
                travada={opcao.esgotada || (noLimite && !marcada)}
                aoTocar={() => aoTocar(opcao)}
              />
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** "Obrigatório" até o grupo ter o mínimo; depois, "Pronto". Por extenso, não só por cor. */
function SituacaoGrupo({ pronto }: { readonly pronto: boolean }) {
  return (
    <span
      className={juntarClasses(
        'shrink-0 rounded-full px-3 py-1 text-xs font-bold',
        pronto ? 'border border-borda text-texto-suave' : 'bg-texto text-fundo',
      )}
    >
      {pronto ? 'Pronto' : 'Obrigatório'}
    </span>
  );
}

interface PropriedadesLinhaOpcao {
  readonly opcao: OpcaoPublica;
  readonly tipo: 'radio' | 'checkbox';
  readonly nomeDoCampo: string;
  readonly marcada: boolean;
  readonly travada: boolean;
  readonly aoTocar: () => void;
}

function LinhaOpcao({ opcao, tipo, nomeDoCampo, marcada, travada, aoTocar }: PropriedadesLinhaOpcao) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3 transition-colors hover:bg-fundo has-checked:bg-principal/10 has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent">
      <input
        type={tipo}
        name={nomeDoCampo}
        checked={marcada}
        disabled={travada}
        onChange={aoTocar}
        className="size-5 shrink-0 accent-principal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:opacity-40"
      />
      <span className={juntarClasses('flex-1', opcao.esgotada && 'text-texto-suave line-through')}>{opcao.nome}</span>{' '}
      <DetalheOpcao opcao={opcao} />
    </label>
  );
}

/** "Esgotada" ou o adicional ("+ R$ 2,00"); opção sem custo não mostra nada. */
function DetalheOpcao({ opcao }: { readonly opcao: OpcaoPublica }) {
  if (opcao.esgotada) {
    return <span className="rounded-full bg-texto px-2.5 py-0.5 text-xs font-semibold text-fundo">Esgotada</span>;
  }
  return opcao.precoAdicional === 0 ? null : (
    <span className="text-sm font-semibold tabular-nums">+ {formatarCentavos(opcao.precoAdicional)}</span>
  );
}
