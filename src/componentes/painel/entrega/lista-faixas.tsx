import type { FaixaDistancia } from '@/contratos';
import {
  type ErrosLinhas,
  type ItemPrevia,
  type LinhaFaixa as TextosFaixa,
  metrosEmKm,
  rotuloDaFaixa,
} from '@/utilitarios/faixas-entrega';

import { LinhaFaixa, LinhaFaixaRemovida } from './linha-faixa';

export const MOTIVO_ULTIMA_FAIXA = 'A última faixa não pode ser excluída: o raio precisa de pelo menos uma faixa.';

interface PropriedadesListaFaixas {
  /** A lista salva ou digitada, sem prévia. */
  readonly linhas: readonly TextosFaixa[];
  /** Com a prévia do raio, cada faixa com o que acontece a ela (as removidas vêm no fim). */
  readonly previa: readonly ItemPrevia[] | null;
  /** A lista original em faixas (para rotular as removidas) e a final; `null` com campo ainda inválido. */
  readonly base: readonly FaixaDistancia[] | null;
  readonly finais: readonly FaixaDistancia[] | null;
  readonly erros: ErrosLinhas;
  readonly aoMudar: (indice: number, campo: 'teto' | 'taxa', texto: string) => void;
  readonly aoExcluir: (indice: number) => void;
}

function situacaoDoItem(item: ItemPrevia | null) {
  if (item === null) {
    return undefined;
  }
  const texto = item.situacao === 'ajustada' ? `Ajustada para ${metrosEmKm((item.final as FaixaDistancia).tetoMetros)} km` : 'Mantida';
  return { tipo: item.situacao, texto };
}

/** As faixas em ordem; com a prévia do raio, as removidas aparecem riscadas no fim. */
export function ListaFaixas({ linhas, previa, base, finais, erros, aoMudar, aoExcluir }: PropriedadesListaFaixas) {
  const itens = previa === null ? linhas.map(() => null) : previa;
  return (
    <ul aria-label="Faixas" className="flex flex-col gap-3">
      {itens.map((item, indice) => {
        if (item?.situacao === 'removida') {
          return <LinhaFaixaRemovida key={indice} numero={indice + 1} descricao={rotuloDaFaixa(base as FaixaDistancia[], indice)} />;
        }
        const linha = linhas[indice] as TextosFaixa;
        return (
          <LinhaFaixa
            key={indice}
            numero={indice + 1}
            descricao={finais === null ? undefined : rotuloDaFaixa(finais, indice)}
            teto={linha.teto}
            taxa={linha.taxa}
            erroTeto={erros[`faixas.${indice}.tetoMetros`]}
            erroTaxa={erros[`faixas.${indice}.taxa`]}
            situacao={situacaoDoItem(item)}
            motivoSemExcluir={linhas.length === 1 ? MOTIVO_ULTIMA_FAIXA : undefined}
            aoMudar={(campo, texto) => aoMudar(indice, campo, texto)}
            aoExcluir={() => aoExcluir(indice)}
          />
        );
      })}
    </ul>
  );
}
