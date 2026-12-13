import { useState } from 'react';

import { DIAS_SEMANA, type DiaSemana, type FaixaHorario } from '@/contratos';
import type { EdicaoLoja } from '@/ganchos/use-edicao-loja';
import { chaveFaixa } from '@/utilitarios/horario';

import { CartaoSecao } from './cartao-secao';
import { DiaHorarios } from './dia-horarios';

const FAIXA_EM_BRANCO: FaixaHorario = { abertura: '', fechamento: '' };

/**
 * Horário de funcionamento da semana (RF23): os sete dias sempre, cada um com até `MAXIMO_FAIXAS_POR_DIA` faixas. Só
 * edita: quem decide se a loja está aberta é o back-end (seção 11.4 do ARQUITETURA.md).
 */
export function CartaoHorarios({ edicao }: { readonly edicao: EdicaoLoja }) {
  const { rascunho: { horarios }, erros } = edicao;
  const [faixaNova, setFaixaNova] = useState<string>();

  function mudarDia(dia: DiaSemana, faixas: FaixaHorario[]) {
    edicao.mudar('horarios', (atuais) => ({ ...atuais, [dia]: faixas }));
  }

  /** A faixa nova entra em branco, no fim do dia, e recebe o foco. */
  function adicionarFaixa(dia: DiaSemana) {
    setFaixaNova(chaveFaixa(dia, horarios[dia].length));
    mudarDia(dia, [...horarios[dia], FAIXA_EM_BRANCO]);
  }

  return (
    <CartaoSecao
      titulo="Horário de funcionamento"
      descricao="Fora destes horários o cardápio mostra a loja fechada, sem você precisar fazer nada. Uma faixa que passa da meia-noite fecha no dia seguinte."
    >
      <div className="flex flex-col">
        {DIAS_SEMANA.map((dia) => (
          <DiaHorarios
            key={dia}
            dia={dia}
            faixas={horarios[dia]}
            erros={erros}
            faixaNova={faixaNova}
            aoMudar={(faixas) => mudarDia(dia, faixas)}
            aoAdicionar={() => adicionarFaixa(dia)}
          />
        ))}
      </div>
    </CartaoSecao>
  );
}
