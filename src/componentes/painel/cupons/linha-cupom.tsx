'use client';

import { useState } from 'react';

import type { Cupom, SalvarCupomEntrada } from '@/contratos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { temCodigo } from '@/servicos/api/erro-api';
import { editarCupom } from '@/servicos/cupons.servico';
import {
  rotuloDaValidade,
  rotuloDoDesconto,
  rotuloDoLimite,
  rotuloDoMinimo,
} from '@/utilitarios/cupons';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { BotaoLinha } from '../cardapio/botao-linha';
import { ConfirmacaoExclusao } from '../cardapio/confirmacao-exclusao';
import { FormularioCupom } from './formulario-cupom';

type Modo = 'vendo' | 'editando' | 'confirmando';

/** O botão que recebe o foco quando a linha volta a mostrar o cupom. */
type BotaoDeVolta = 'editar' | 'excluir';

interface PropriedadesLinhaCupom {
  readonly cupom: Cupom;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  readonly aoAlterarAtivo: (cupom: Cupom) => void;
  readonly aoSalvar: (cupom: Cupom) => void;
  /** Resolve com `true` se o cupom foi excluído. */
  readonly aoExcluir: (cupom: Cupom) => Promise<boolean>;
  /** A edição achou que o cupom não existe mais. */
  readonly aoNaoEncontrado: (erro: unknown) => void;
}

/** Os detalhes do cupom que a lista mostra, como pares rótulo e valor. */
function detalhesDoCupom(cupom: Cupom): readonly (readonly [string, string])[] {
  const detalhes = [
    ['Validade', rotuloDaValidade(cupom.validoAte)],
    ['Subtotal mínimo', rotuloDoMinimo(cupom.subtotalMinimo)],
    ['Limite', rotuloDoLimite(cupom)],
    ['Usos realizados', String(cupom.usosRealizados)],
  ] as const;
  return cupom.umUsoPorCliente ? [...detalhes, ['Por cliente', 'Um uso por cliente'] as const] : detalhes;
}

function Detalhes({ cupom }: { readonly cupom: Cupom }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-3">
      {detalhesDoCupom(cupom).map(([rotulo, valor]) => (
        <div key={rotulo} className="flex flex-col">
          <dt className="text-sm text-texto-suave">{rotulo}</dt>
          <dd className="font-semibold">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

/** O canhoto do tíquete: o código, o desconto e a situação. */
function Canhoto({ cupom }: { readonly cupom: Cupom }) {
  const { codigo, ativo } = cupom;
  return (
    <div className="flex flex-col gap-1 border-b border-dashed border-borda pb-3 sm:border-r sm:border-b-0 sm:pr-5 sm:pb-0">
      <p className={juntarClasses('font-titulo text-xl font-bold tracking-wide break-all', !ativo && 'text-texto-suave')}>
        {codigo}
      </p>
      <p className="text-2xl font-bold tabular-nums">{rotuloDoDesconto(cupom)}</p>
      <p
        className={juntarClasses(
          'self-start rounded-full border px-3 py-0.5 text-sm font-semibold',
          ativo ? 'border-texto' : 'border-borda text-texto-suave',
        )}
      >
        {ativo ? 'Ativo' : 'Inativo'}
      </p>
    </div>
  );
}

interface PropriedadesAcoes {
  readonly cupom: Cupom;
  readonly ocupado: boolean;
  readonly aoEditar: () => void;
  readonly aoAlterarAtivo: () => void;
  readonly aoExcluir: () => void;
  readonly refDeVolta: ReturnType<typeof useFocoDeVolta<BotaoDeVolta>>['refDeVolta'];
}

/** Editar, ativar ou desativar e excluir o cupom. */
function Acoes({ cupom, ocupado, aoEditar, aoAlterarAtivo, aoExcluir, refDeVolta }: PropriedadesAcoes) {
  const { codigo, ativo } = cupom;
  return (
    <div className="grid grid-cols-3 gap-2 md:flex">
      <BotaoLinha ref={refDeVolta('editar')} travado={ocupado} aria-label={`Editar ${codigo}`} onClick={aoEditar}>
        Editar
      </BotaoLinha>
      <BotaoLinha
        travado={ocupado}
        aria-label={`${ativo ? 'Desativar' : 'Ativar'} ${codigo}`}
        onClick={aoAlterarAtivo}
      >
        {ativo ? 'Desativar' : 'Ativar'}
      </BotaoLinha>
      <BotaoLinha ref={refDeVolta('excluir')} travado={ocupado} aria-label={`Excluir ${codigo}`} onClick={aoExcluir}>
        Excluir
      </BotaoLinha>
    </div>
  );
}

/**
 * Um cupom na lista, como um tíquete: o código e o desconto no canhoto, e do outro lado da picotagem os
 * detalhes (RF27, seção 3.11), com quantas vezes foi usado. Editar e excluir acontecem na própria linha; ao
 * voltar, o foco volta ao botão que os abriu.
 */
export function LinhaCupom({ cupom, ocupado, aoAlterarAtivo, aoSalvar, aoExcluir, aoNaoEncontrado }: PropriedadesLinhaCupom) {
  const { codigo } = cupom;
  const [modo, setModo] = useState<Modo>('vendo');
  const { marcar, refDeVolta } = useFocoDeVolta<BotaoDeVolta>();

  function voltar(botao: BotaoDeVolta) {
    marcar(botao);
    setModo('vendo');
  }

  /** Se o cupom já não existe, a edição fecha e a tela relê a lista e mostra a mensagem. */
  function salvarEdicao(token: string, entrada: SalvarCupomEntrada) {
    return editarCupom(token, cupom.id, entrada).catch((erro: unknown) => {
      if (temCodigo(erro, 'CUPOM_NAO_ENCONTRADO')) {
        voltar('editar');
        aoNaoEncontrado(erro);
      }
      throw erro;
    });
  }

  async function confirmarExclusao() {
    if (!(await aoExcluir(cupom))) {
      voltar('excluir');
    }
  }

  if (modo === 'editando') {
    return (
      <li aria-label={codigo} className="rounded-xl border border-texto bg-superficie p-4">
        <FormularioCupom
          nome={`Editar ${codigo}`}
          rotuloBotao="Salvar cupom"
          cupom={cupom}
          salvar={salvarEdicao}
          focarAoAbrir
          aoConcluir={(salvo) => {
            aoSalvar(salvo);
            voltar('editar');
          }}
        >
          <BotaoLinha travado={false} className="min-h-12" onClick={() => voltar('editar')}>
            Cancelar
          </BotaoLinha>
        </FormularioCupom>
      </li>
    );
  }

  return (
    <li
      aria-label={codigo}
      className="grid gap-x-5 gap-y-3 rounded-xl border border-borda bg-superficie p-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"
    >
      <Canhoto cupom={cupom} />
      <div className="flex min-w-0 flex-col gap-3">
        <Detalhes cupom={cupom} />
        {modo === 'confirmando' ? (
          <ConfirmacaoExclusao
            pergunta={`Excluir o cupom ${codigo}? Os pedidos já feitos com ele não mudam.`}
            ocupado={ocupado}
            aoConfirmar={() => void confirmarExclusao()}
            aoCancelar={() => voltar('excluir')}
          />
        ) : (
          <Acoes
            cupom={cupom}
            ocupado={ocupado}
            aoEditar={() => setModo('editando')}
            aoAlterarAtivo={() => aoAlterarAtivo(cupom)}
            aoExcluir={() => setModo('confirmando')}
            refDeVolta={refDeVolta}
          />
        )}
      </div>
    </li>
  );
}
