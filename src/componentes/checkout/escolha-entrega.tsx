'use client';

import { useState } from 'react';

import { entregaEscolhida, podeContinuar, type TipoEntrega } from '@/checkout/entrega';
import type { Entrega } from '@/checkout/use-entrega';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { ESTILO_ACAO_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { EnderecoEntrega, EntregaPedidoEntrada, LojaPublica } from '@/contratos';
import { SEM_ERROS } from '@/utilitarios/erros-formulario';

import { EnderecoDelivery } from './endereco-delivery';
import { OpcaoEscolha } from './opcao-escolha';

interface PropriedadesEscolhaEntrega {
  readonly entrega: Entrega;
  /** Com a loja no modo `raio` ainda não há tela do raio (F85): só a Retirada. */
  readonly modoEntrega: LojaPublica['modoEntrega'];
  /** Endereços lembrados nesta loja (E2-1 revista). */
  readonly enderecos: readonly EnderecoEntrega[];
  readonly aoConcluir: (entrega: EntregaPedidoEntrada) => void;
}

/**
 * Retirada no local ou Delivery (RF05), oferecidos por toda loja (E2-8). No Delivery, o endereço
 * pelo CEP (RF16). Continuar só conclui com a entrega válida pelo contrato.
 */
export function EscolhaEntrega({ entrega, modoEntrega, enderecos, aoConcluir }: PropriedadesEscolhaEntrega) {
  const [erros, setErros] = useState(SEM_ERROS);
  const { estado } = entrega;
  const escolherTipo = (tipo: TipoEntrega) => {
    setErros(SEM_ERROS);
    entrega.escolherTipo(tipo);
  };
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Como você quer receber o pedido</legend>
        <OpcaoEscolha grupo="tipoEntrega" valor="retirada" titulo="Retirada no local" detalhe="Sem taxa de entrega" atual={estado.tipo} aoEscolher={escolherTipo} focar />
        {modoEntrega === 'bairro' && (
          <OpcaoEscolha grupo="tipoEntrega" valor="delivery" titulo="Delivery" detalhe="Taxa pelo bairro do endereço" atual={estado.tipo} aoEscolher={escolherTipo} />
        )}
      </fieldset>
      <AvisoErro mensagem={erros.campos.tipo} />
      {estado.tipo === 'delivery' && (
        <EnderecoDelivery entrega={entrega} enderecos={enderecos} erros={erros} aoRetirar={() => escolherTipo('retirada')} />
      )}
      {podeContinuar(estado) && (
        <button
          type="button"
          onClick={() => {
            const resultado = entregaEscolhida(estado);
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
