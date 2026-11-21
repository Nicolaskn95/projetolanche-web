'use client';

import { useState } from 'react';

import { entregaEscolhida, podeContinuar, type TipoEntrega } from '@/checkout/entrega';
import type { Entrega } from '@/checkout/use-entrega';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { ESTILO_ACAO_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { EnderecoEntrega, EntregaPedidoEntrada } from '@/contratos';
import { SEM_ERROS } from '@/utilitarios/erros-formulario';

import { EnderecoDelivery } from './endereco-delivery';

interface PropriedadesEscolhaEntrega {
  readonly entrega: Entrega;
  /** Endereços lembrados nesta loja (E2-1 revista). */
  readonly enderecos: readonly EnderecoEntrega[];
  readonly aoConcluir: (entrega: EntregaPedidoEntrada) => void;
}

/**
 * Retirada no local ou Delivery (RF05), oferecidos por toda loja (E2-8). No Delivery, o endereço
 * pelo CEP (RF16). Continuar só conclui com a entrega válida pelo contrato.
 */
export function EscolhaEntrega({ entrega, enderecos, aoConcluir }: PropriedadesEscolhaEntrega) {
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
        <OpcaoTipo tipo="retirada" titulo="Retirada no local" detalhe="Sem taxa de entrega" atual={estado.tipo} aoEscolher={escolherTipo} focar />
        <OpcaoTipo tipo="delivery" titulo="Delivery" detalhe="Taxa pelo bairro do endereço" atual={estado.tipo} aoEscolher={escolherTipo} />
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

interface PropriedadesOpcaoTipo {
  readonly tipo: TipoEntrega;
  readonly titulo: string;
  readonly detalhe: string;
  readonly atual: TipoEntrega | null;
  readonly aoEscolher: (tipo: TipoEntrega) => void;
  /** Recebe o foco ao aparecer: é para onde o cliente vai depois dos dados. */
  readonly focar?: boolean;
}

function OpcaoTipo({ tipo, titulo, detalhe, atual, aoEscolher, focar }: PropriedadesOpcaoTipo) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border border-borda bg-superficie px-4 py-3 transition-colors hover:border-texto-suave has-checked:border-principal has-checked:bg-principal/10 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto">
      <input
        type="radio"
        name="tipoEntrega"
        value={tipo}
        checked={atual === tipo}
        autoFocus={focar}
        onChange={() => aoEscolher(tipo)}
        className="size-5 shrink-0 accent-principal focus-visible:outline-none"
      />
      <span className="flex flex-col">
        <span className="font-semibold">{titulo}</span>{' '}
        <span className="text-sm text-texto-suave">{detalhe}</span>
      </span>
    </label>
  );
}
