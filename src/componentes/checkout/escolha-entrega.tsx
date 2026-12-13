'use client';

import { useState } from 'react';

import { entregaEscolhida, podeContinuar, type TipoEntrega } from '@/checkout/entrega';
import { entregaRaioEscolhida } from '@/checkout/entrega-raio';
import type { EnderecoLembrado } from '@/checkout/registro-cliente';
import type { Entrega } from '@/checkout/use-entrega';
import type { EntregaRaio } from '@/checkout/use-entrega-raio';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { ESTILO_ACAO_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { EntregaPedidoEntrada, LojaPublica } from '@/contratos';
import { SEM_ERROS } from '@/utilitarios/erros-formulario';

import { EnderecoDelivery } from './endereco-delivery';
import { EnderecoRaio } from './endereco-raio';
import { OpcaoEscolha } from './opcao-escolha';

interface PropriedadesEscolhaEntrega {
  /** O endereço do modo bairro (CEP e bairro atendido). */
  readonly entrega: Entrega;
  /** O endereço do modo raio (taxa pela distância; mapa só se o endereço for impreciso). */
  readonly raio: EntregaRaio;
  readonly modoEntrega: LojaPublica['modoEntrega'];
  /** Endereços lembrados nesta loja (E2-1 revista), com o ponto confirmado no modo raio (p13). */
  readonly enderecos: readonly EnderecoLembrado[];
  readonly aoConcluir: (entrega: EntregaPedidoEntrada) => void;
}

/**
 * Retirada no local ou Delivery (RF05), oferecidos por toda loja (E2-8). No Delivery, o endereço
 * pelo CEP e o bairro (modo bairro) ou pela distância até o endereço (modo raio, RF16). Continuar só
 * conclui com a entrega válida pelo contrato.
 */
export function EscolhaEntrega({ entrega, raio, modoEntrega, enderecos, aoConcluir }: PropriedadesEscolhaEntrega) {
  const [erros, setErros] = useState(SEM_ERROS);
  const { estado } = entrega;
  const noRaio = modoEntrega === 'raio' && estado.tipo === 'delivery';
  const podeConcluir = noRaio ? raio.estado.calculo.etapa === 'atendido' : podeContinuar(estado);
  const escolherTipo = (tipo: TipoEntrega) => {
    setErros(SEM_ERROS);
    entrega.escolherTipo(tipo);
  };
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Como você quer receber o pedido</legend>
        <OpcaoEscolha grupo="tipoEntrega" valor="retirada" titulo="Retirada no local" detalhe="Sem taxa de entrega" atual={estado.tipo} aoEscolher={escolherTipo} focar />
        <OpcaoEscolha
          grupo="tipoEntrega"
          valor="delivery"
          titulo="Delivery"
          detalhe={modoEntrega === 'raio' ? 'Taxa pela distância até o local' : 'Taxa pelo bairro do endereço'}
          atual={estado.tipo}
          aoEscolher={escolherTipo}
        />
      </fieldset>
      <AvisoErro mensagem={erros.campos.tipo} />
      {estado.tipo === 'delivery' &&
        (noRaio ? (
          <EnderecoRaio raio={raio} enderecos={enderecos} erros={erros} aoRetirar={() => escolherTipo('retirada')} />
        ) : (
          <EnderecoDelivery entrega={entrega} enderecos={enderecos} erros={erros} aoRetirar={() => escolherTipo('retirada')} />
        ))}
      {podeConcluir && (
        <button
          type="button"
          onClick={() => {
            const resultado = noRaio ? entregaRaioEscolhida(raio.estado) : entregaEscolhida(estado);
            if (resultado.sucesso) {
              aoConcluir(resultado.entrega);
            } else {
              setErros(resultado.erros);
            }
          }}
          className={`${ESTILO_ACAO_LOJA} self-stretch md:self-start`}
        >
          Continuar
        </button>
      )}
    </div>
  );
}
