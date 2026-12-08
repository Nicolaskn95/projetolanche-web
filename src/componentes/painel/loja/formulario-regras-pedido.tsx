'use client';

import { useState } from 'react';

import { atualizarRegrasPedidoEntradaSchema, type LojaPainel } from '@/contratos';
import { CampoDinheiro } from '@/componentes/base/campo-mascarado';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarRegrasPedido } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { somenteDigitos } from '@/utilitarios/formatar-contato';
import { entradaDasRegras, textosDasRegras, type TextosRegrasPedido } from '@/utilitarios/regras-pedido';

import { CartaoFormulario } from './cartao-formulario';

type CampoRegra = keyof TextosRegrasPedido;

interface DefinicaoCampoRegra {
  readonly nome: CampoRegra;
  readonly rotulo: string;
  readonly dica: string;
  readonly inputMode: 'decimal' | 'numeric';
  readonly placeholder: string;
  /** Reduz o que foi digitado ao que o campo aceita. */
  readonly limpar: (digitado: string) => string;
  /** Largura na grade de 2 colunas, a partir da tela pequena. */
  readonly className?: string;
}

const DICA_TEMPO = 'Em minutos, de 1 a 240. Deixe em branco para não informar.';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const DEFINICAO_CAMPOS: readonly DefinicaoCampoRegra[] = [
  {
    nome: 'tempoEstimadoEntregaMinutos',
    rotulo: 'Tempo estimado de entrega',
    dica: DICA_TEMPO,
    inputMode: 'numeric',
    placeholder: 'Não informado',
    limpar: somenteDigitos,
  },
  {
    nome: 'tempoEstimadoRetiradaMinutos',
    rotulo: 'Tempo estimado de retirada',
    dica: DICA_TEMPO,
    inputMode: 'numeric',
    placeholder: 'Não informado',
    limpar: somenteDigitos,
  },
];

const CAMPOS = ['pedidoMinimo', ...DEFINICAO_CAMPOS.map((campo) => campo.nome)];

interface PropriedadesFormularioRegrasPedido {
  readonly loja: LojaPainel;
  /** Recebe a loja que a rota devolveu. */
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/**
 * Pedido mínimo e tempos estimados de entrega e de retirada (RF25), mostrados ao cliente no
 * cardápio e no checkout. O mínimo é digitado em reais e enviado em centavos; tempo em branco
 * vai como `null`.
 */
export function FormularioRegrasPedido({ loja, aoSalvar }: PropriedadesFormularioRegrasPedido) {
  const { chamarAutenticado } = useSessao();
  const [textos, setTextos] = useState(() => textosDasRegras(loja));
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarRegrasPedidoEntradaSchema,
    campos: CAMPOS,
    montarEntrada: () => entradaDasRegras(textos),
    enviar: (entrada) => chamarAutenticado((token) => atualizarRegrasPedido(token, entrada)),
    aoConcluir: (salva) => {
      setTextos(textosDasRegras(salva));
      aoSalvar(salva);
    },
    continuaNaTela: true,
  });

  function mudar(nome: CampoRegra, texto: string) {
    limparAvisos();
    setTextos({ ...textos, [nome]: texto });
  }

  return (
    <CartaoFormulario
      nivelTitulo="h3"
      titulo="Regras de pedido"
      descricao="O cliente vê o mínimo e os tempos no cardápio e na hora de finalizar o pedido."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Regras salvas.' : undefined}
      rotuloBotao="Salvar regras"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <CampoDinheiro
          rotulo="Pedido mínimo para entrega"
          nome="pedidoMinimo"
          dica="Sobre o valor dos itens, sem a taxa. A retirada não tem mínimo. Zero deixa a entrega sem mínimo."
          className="sm:col-span-2"
          valor={textos.pedidoMinimo}
          aoMudar={(texto) => mudar('pedidoMinimo', texto)}
          erro={erros.campos.pedidoMinimo}
        />
        {DEFINICAO_CAMPOS.map(({ nome, limpar, ...campo }) => (
          <CampoTexto
            key={nome}
            nome={nome}
            autoComplete="off"
            {...campo}
            value={textos[nome]}
            onChange={(evento) => mudar(nome, limpar(evento.target.value))}
            erro={erros.campos[nome]}
          />
        ))}
      </div>
    </CartaoFormulario>
  );
}
