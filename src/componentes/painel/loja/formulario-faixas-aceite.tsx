'use client';

import { useState } from 'react';
import { z } from 'zod';

import { atualizarFaixasAceiteEntradaSchema, type LojaPainel } from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarFaixasAceite } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { somenteDigitos } from '@/utilitarios/formatar-contato';
import { minutosDaFaixa } from '@/utilitarios/prazo-aceite';

import { CartaoFormulario } from './cartao-formulario';

const AMARELO = 'faixasAceite.percentualAmarelo';
const VERMELHO = 'faixasAceite.percentualVermelho';
const CAMPOS = [AMARELO, VERMELHO];

/** Campo vazio é erro, não zero: o `Number('')` do contrato valeria 0, então ele vira `undefined`. */
const percentualPreenchido = z.number({ error: 'Preencha o percentual.' });
const esquemaPreenchido = z.object({
  faixasAceite: z.object({ percentualAmarelo: percentualPreenchido, percentualVermelho: percentualPreenchido }),
});
const esquema = esquemaPreenchido.and(atualizarFaixasAceiteEntradaSchema);

function numeroOuAusente(texto: string): number | undefined {
  return texto === '' ? undefined : Number(texto);
}

interface PropriedadesFormularioFaixasAceite {
  readonly loja: LojaPainel;
  /** Recebe a loja que a rota devolveu. */
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/**
 * Onde começam o amarelo e o vermelho dos cartões da coluna Novo, em % do prazo de aceite
 * (item 14 da rc.3), com a conversão em minutos para o prazo atual da loja.
 */
export function FormularioFaixasAceite({ loja, aoSalvar }: PropriedadesFormularioFaixasAceite) {
  const { chamarAutenticado } = useSessao();
  const [amarelo, setAmarelo] = useState(String(loja.faixasAceite.percentualAmarelo));
  const [vermelho, setVermelho] = useState(String(loja.faixasAceite.percentualVermelho));
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema,
    campos: CAMPOS,
    montarEntrada: () => ({
      faixasAceite: { percentualAmarelo: numeroOuAusente(amarelo), percentualVermelho: numeroOuAusente(vermelho) },
    }),
    enviar: (entrada) => chamarAutenticado((token) => atualizarFaixasAceite(token, entrada)),
    aoConcluir: aoSalvar,
    continuaNaTela: true,
  });
  const prazo = loja.prazoAceiteMinutos;

  function campo(nome: string, rotulo: string, valor: string, mudar: (texto: string) => void) {
    return (
      <CampoTexto
        nome={nome}
        rotulo={rotulo}
        dica="De 0 a 99."
        inputMode="numeric"
        autoComplete="off"
        value={valor}
        onChange={(evento) => {
          limparAvisos();
          mudar(somenteDigitos(evento.target.value));
        }}
        erro={erros.campos[nome]}
      />
    );
  }

  return (
    <CartaoFormulario
      titulo="Alertas da coluna Novo"
      descricao="Quanto do prazo de aceite precisa passar para o cartão do pedido ficar amarelo e depois vermelho no Kanban."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Alertas salvos.' : undefined}
      rotuloBotao="Salvar alertas"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {campo(AMARELO, 'Início do amarelo (%)', amarelo, setAmarelo)}
        {campo(VERMELHO, 'Início do vermelho (%)', vermelho, setVermelho)}
      </div>
      <p className="text-sm font-semibold text-texto-suave">
        No prazo de {prazo} min: amarelo aos {minutosDaFaixa(prazo, Number(amarelo))} min, vermelho aos{' '}
        {minutosDaFaixa(prazo, Number(vermelho))} min.
      </p>
    </CartaoFormulario>
  );
}
