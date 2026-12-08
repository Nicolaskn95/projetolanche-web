'use client';

import { useState } from 'react';

import {
  atualizarHorariosLojaEntradaSchema,
  DIAS_SEMANA,
  type DiaSemana,
  type FaixaHorario,
  type HorariosSemana,
} from '@/contratos';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarHorariosLoja } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { camposDosHorarios, chaveFaixa } from '@/utilitarios/horario';

import { CartaoFormulario } from './cartao-formulario';
import { DiaHorarios } from './dia-horarios';

const FAIXA_EM_BRANCO: FaixaHorario = { abertura: '', fechamento: '' };

/**
 * Horário de funcionamento da semana (RF23): os sete dias sempre, cada um com até
 * `MAXIMO_FAIXAS_POR_DIA` faixas. Só edita e envia: quem decide se a loja está aberta é o
 * back-end (seção 11.4 do ARQUITETURA.md).
 */
export function FormularioHorariosLoja({ inicial }: { readonly inicial: HorariosSemana }) {
  const { chamarAutenticado } = useSessao();
  const [horarios, setHorarios] = useState(inicial);
  const [faixaNova, setFaixaNova] = useState<string>();
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarHorariosLojaEntradaSchema,
    campos: camposDosHorarios(horarios),
    montarEntrada: () => ({ horarios }),
    enviar: (entrada) => chamarAutenticado((token) => atualizarHorariosLoja(token, entrada)),
    aoConcluir: (loja) => setHorarios(loja.horarios),
    continuaNaTela: true,
  });

  /** Qualquer mudança tira os avisos: o erro pode ter mudado de faixa e o salvo já não vale. */
  function mudarDia(dia: DiaSemana, faixas: FaixaHorario[]) {
    limparAvisos();
    setHorarios({ ...horarios, [dia]: faixas });
  }

  /** A faixa nova entra em branco, no fim do dia, e recebe o foco. */
  function adicionarFaixa(dia: DiaSemana) {
    setFaixaNova(chaveFaixa(dia, horarios[dia].length));
    mudarDia(dia, [...horarios[dia], FAIXA_EM_BRANCO]);
  }

  return (
    <CartaoFormulario
      nivelTitulo="h3"
      titulo="Horário de funcionamento"
      descricao="Fora destes horários o cardápio mostra a loja fechada, sem você precisar fazer nada. Uma faixa que passa da meia-noite fecha no dia seguinte."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Horários salvos.' : undefined}
      rotuloBotao="Salvar horários"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div className="flex flex-col">
        {DIAS_SEMANA.map((dia) => (
          <DiaHorarios
            key={dia}
            dia={dia}
            faixas={horarios[dia]}
            erros={erros.campos}
            faixaNova={faixaNova}
            aoMudar={(faixas) => mudarDia(dia, faixas)}
            aoAdicionar={() => adicionarFaixa(dia)}
          />
        ))}
      </div>
    </CartaoFormulario>
  );
}
