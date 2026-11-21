'use client';

import type { EstadoPagamento } from '@/checkout/pagamento';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { CampoTexto } from '@/componentes/base/campo-texto';
import type { FormaPagamento } from '@/contratos';
import { limparTextoReais } from '@/utilitarios/dinheiro';

import { OpcaoEscolha } from './opcao-escolha';

interface PropriedadesPagamento {
  readonly estado: EstadoPagamento;
  readonly aoMudar: (estado: EstadoPagamento) => void;
  readonly erroForma?: string;
  /** Do contrato, antes do envio, ou do servidor (TROCO_INSUFICIENTE). */
  readonly erroTroco?: string;
}

/**
 * Como o cliente paga (RF06, sem PIX na etapa 2): Dinheiro, com "troco para" opcional (seção 5.3),
 * ou Cartão na Entrega, que não pede nada. Os dois aparecem em toda loja (E2-8).
 */
export function PagamentoPedido({ estado, aoMudar, erroForma, erroTroco }: PropriedadesPagamento) {
  const escolherForma = (forma: FormaPagamento) => aoMudar({ ...estado, forma });
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Forma de pagamento</legend>
        <OpcaoEscolha grupo="formaPagamento" valor="dinheiro" titulo="Dinheiro" detalhe="Pague ao receber o pedido" atual={estado.forma} aoEscolher={escolherForma} focar />
        <OpcaoEscolha grupo="formaPagamento" valor="cartao_entrega" titulo="Cartão na entrega" detalhe="Na maquininha, ao receber o pedido" atual={estado.forma} aoEscolher={escolherForma} />
      </fieldset>
      <AvisoErro mensagem={erroForma} />
      {estado.forma === 'dinheiro' && (
        <CampoTexto
          rotulo="Troco para (opcional)"
          nome="trocoPara"
          inputMode="decimal"
          placeholder="0,00"
          dica="Em reais. Deixe em branco se não precisar de troco."
          value={estado.trocoPara}
          onChange={(evento) => aoMudar({ ...estado, trocoPara: limparTextoReais(evento.target.value) })}
          erro={erroTroco}
        />
      )}
    </div>
  );
}
