'use client';

import { useState } from 'react';

import { atualizarPrazoAceiteEntradaSchema, type LojaPainel } from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarPrazoAceite } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { somenteDigitos } from '@/utilitarios/formatar-contato';

import { CartaoFormulario } from './cartao-formulario';

const CAMPOS = ['prazoAceiteMinutos'];

interface PropriedadesFormularioPrazoAceite {
  readonly loja: LojaPainel;
  /** Recebe a loja que a rota devolveu. */
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/**
 * Prazo de aceite da loja (RF37): minutos de 5 a 60. O cancelamento automático não se desliga;
 * o servidor é quem cancela (seção 5.7).
 */
export function FormularioPrazoAceite({ loja, aoSalvar }: PropriedadesFormularioPrazoAceite) {
  const { chamarAutenticado } = useSessao();
  const [texto, setTexto] = useState(String(loja.prazoAceiteMinutos));
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarPrazoAceiteEntradaSchema,
    campos: CAMPOS,
    montarEntrada: () => ({ prazoAceiteMinutos: Number(texto) }),
    enviar: (entrada) => chamarAutenticado((token) => atualizarPrazoAceite(token, entrada)),
    aoConcluir: aoSalvar,
    continuaNaTela: true,
  });

  return (
    <CartaoFormulario
      titulo="Prazo de aceite"
      descricao="Pedido em Novo sem resposta nesse prazo é cancelado automaticamente e o cliente é avisado. O cancelamento automático não pode ser desligado. O novo prazo vale para os pedidos que chegarem depois de salvar."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Prazo salvo.' : undefined}
      rotuloBotao="Salvar prazo"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <CampoTexto
        nome="prazoAceiteMinutos"
        rotulo="Prazo de aceite (minutos)"
        dica="De 5 a 60 minutos."
        inputMode="numeric"
        autoComplete="off"
        value={texto}
        onChange={(evento) => {
          limparAvisos();
          setTexto(somenteDigitos(evento.target.value));
        }}
        erro={erros.campos.prazoAceiteMinutos}
      />
    </CartaoFormulario>
  );
}
