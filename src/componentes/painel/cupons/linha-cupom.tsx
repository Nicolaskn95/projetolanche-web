'use client';

import { useState } from 'react';

import type { Cupom, SalvarCupomEntrada } from '@/contratos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { temCodigo } from '@/servicos/api/erro-api';
import { editarCupom } from '@/servicos/cupons.servico';
import {
  ROTULOS_SITUACAO_CUPOM,
  rotuloDaValidade,
  rotuloDoDesconto,
  rotuloDoLimite,
  rotuloDoMinimo,
  situacaoDoCupom,
  type SituacaoCupom,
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
  /** Data civil de hoje (`AAAA-MM-DD`, no fuso da loja) para saber se o cupom venceu. */
  readonly hoje: string;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  readonly aoAlterarAtivo: (cupom: Cupom) => void;
  readonly aoSalvar: (cupom: Cupom) => void;
  /** Resolve com `true` se o cupom foi excluído. */
  readonly aoExcluir: (cupom: Cupom) => Promise<boolean>;
  /** A edição achou que o cupom não existe mais. */
  readonly aoNaoEncontrado: (erro: unknown) => void;
}

const ESTILO_SITUACAO: Record<SituacaoCupom, string> = {
  ativo: 'border-texto bg-texto text-fundo',
  inativo: 'border-borda bg-superficie text-texto-suave',
  vencido: 'border-alerta/50 bg-alerta-fundo text-alerta',
};

/** Os detalhes do cupom que o voucher mostra, como pares rótulo e valor. */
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
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
      {detalhesDoCupom(cupom).map(([rotulo, valor]) => (
        <div key={rotulo} className="flex flex-col">
          <dt className="text-xs font-medium text-texto-suave">{rotulo}</dt>
          <dd className="voucher-valor text-sm font-semibold">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

/** O canhoto do voucher: código em destaque, desconto e situação em texto. */
function Canhoto({ cupom, situacao }: { readonly cupom: Cupom; readonly situacao: SituacaoCupom }) {
  return (
    <div className="flex flex-col gap-3 px-4 pt-4 pb-1 sm:px-5 sm:pt-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider text-texto-suave uppercase">Cupom</span>
        <span
          className={juntarClasses(
            'rounded-full border px-3 py-0.5 text-xs font-semibold',
            ESTILO_SITUACAO[situacao],
          )}
        >
          {ROTULOS_SITUACAO_CUPOM[situacao]}
        </span>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <p className="voucher-codigo inline-flex max-w-full items-center rounded-lg px-3 py-1.5 font-mono text-lg font-bold tracking-widest break-all">
          {cupom.codigo}
        </p>
        <p className="voucher-desconto font-titulo text-2xl font-extrabold tracking-tight tabular-nums">
          {rotuloDoDesconto(cupom)}
        </p>
      </div>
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
    <div className="grid grid-cols-3 gap-2">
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
 * Um cupom na lista em formato de voucher (F68, RF27, seção 3.11): código e desconto no canhoto,
 * recortes laterais com linha tracejada separando os detalhes e as ações. Editar e excluir
 * acontecem no próprio cartão; ao voltar, o foco volta ao botão que os abriu.
 */
export function LinhaCupom({
  cupom,
  hoje,
  ocupado,
  aoAlterarAtivo,
  aoSalvar,
  aoExcluir,
  aoNaoEncontrado,
}: PropriedadesLinhaCupom) {
  const { codigo } = cupom;
  const [modo, setModo] = useState<Modo>('vendo');
  const { marcar, refDeVolta } = useFocoDeVolta<BotaoDeVolta>();
  const situacao = situacaoDoCupom(cupom, hoje);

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
      <li aria-label={codigo} className="rounded-2xl border border-texto bg-superficie p-5 lg:col-span-2">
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
      className={juntarClasses('voucher-cupom', situacao !== 'ativo' && 'voucher-esmaecido')}
    >
      <Canhoto cupom={cupom} situacao={situacao} />
      <div aria-hidden="true" className="voucher-divisoria" />
      <div className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-4 sm:px-5 sm:pb-5">
        <Detalhes cupom={cupom} />
        <div className="mt-auto">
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
      </div>
    </li>
  );
}
