import { CampoDinheiro } from '@/componentes/base/campo-mascarado';
import { CampoTexto } from '@/componentes/base/campo-texto';
import type { SituacaoFaixa } from '@/utilitarios/faixas-entrega';

import { BotaoLinha } from '../cardapio/botao-linha';

interface PropriedadesLinhaFaixa {
  /** Posição da faixa na lista, a partir de 1. */
  readonly numero: number;
  /** "Até 2 km" ou "Acima de 2 km até 5 km"; `undefined` enquanto o teto não vale. */
  readonly descricao: string | undefined;
  readonly teto: string;
  readonly taxa: string;
  readonly erroTeto?: string;
  readonly erroTaxa?: string;
  /** O que a prévia do raio fará com a faixa; sem prévia, `undefined`. */
  readonly situacao?: { readonly tipo: SituacaoFaixa; readonly texto: string };
  /** Por que a faixa não pode ser excluída (a última restante, p17); `undefined` se pode. */
  readonly motivoSemExcluir?: string;
  readonly aoMudar: (campo: 'teto' | 'taxa', texto: string) => void;
  readonly aoExcluir: () => void;
}

const CLASSE_DA_SITUACAO: Record<SituacaoFaixa, string> = {
  intacta: 'text-texto-suave',
  ajustada: 'bg-alerta-fundo text-alerta',
  removida: 'bg-erro-fundo text-erro',
};

/** Uma faixa de distância: o teto em km e o valor, com o que a prévia fará com ela e a exclusão. */
export function LinhaFaixa({
  numero,
  descricao,
  teto,
  taxa,
  erroTeto,
  erroTaxa,
  situacao,
  motivoSemExcluir,
  aoMudar,
  aoExcluir,
}: PropriedadesLinhaFaixa) {
  const idMotivo = `motivo-faixa-${numero}`;
  return (
    <li aria-label={`Faixa ${numero}`} className="flex flex-col gap-3 rounded-xl border border-borda bg-superficie p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-titulo text-lg font-bold">{descricao === undefined ? `Faixa ${numero}` : descricao}</p>
        {situacao !== undefined && (
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${CLASSE_DA_SITUACAO[situacao.tipo]}`}>{situacao.texto}</span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
        <CampoTexto
          rotulo={`Distância até (km), faixa ${numero}`}
          nome={`faixas.${numero - 1}.tetoMetros`}
          inputMode="decimal"
          autoComplete="off"
          value={teto}
          onChange={(evento) => aoMudar('teto', evento.target.value)}
          erro={erroTeto}
        />
        <CampoDinheiro
          rotulo={`Valor da entrega, faixa ${numero}`}
          nome={`faixas.${numero - 1}.taxa`}
          valor={taxa}
          aoMudar={(texto) => aoMudar('taxa', texto)}
          erro={erroTaxa}
        />
        <BotaoLinha
          travado={motivoSemExcluir !== undefined}
          aria-label={`Excluir faixa ${numero}`}
          aria-describedby={motivoSemExcluir === undefined ? undefined : idMotivo}
          onClick={aoExcluir}
          className="sm:mt-7"
        >
          Excluir
        </BotaoLinha>
      </div>
      {motivoSemExcluir !== undefined && (
        <p id={idMotivo} className="text-sm text-texto-suave">
          {motivoSemExcluir}
        </p>
      )}
    </li>
  );
}

interface PropriedadesLinhaFaixaRemovida {
  readonly numero: number;
  readonly descricao: string;
}

/** Faixa que o novo raio tira: aparece riscada, só para o lojista ver o que perde antes de salvar. */
export function LinhaFaixaRemovida({ numero, descricao }: PropriedadesLinhaFaixaRemovida) {
  return (
    <li
      aria-label={`Faixa ${numero}, removida`}
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-erro/50 bg-erro-fundo/40 p-4"
    >
      <p className="font-titulo text-lg font-bold text-texto-suave line-through">{descricao}</p>
      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${CLASSE_DA_SITUACAO.removida}`}>Removida: fica acima do novo raio</span>
    </li>
  );
}
