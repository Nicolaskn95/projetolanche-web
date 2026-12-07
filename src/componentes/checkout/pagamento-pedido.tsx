'use client';

import type { EstadoPagamento } from '@/checkout/pagamento';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { CampoDinheiro } from '@/componentes/base/campo-mascarado';
import type { FormaPagamento } from '@/contratos';

import { OpcaoEscolha } from './opcao-escolha';

interface PropriedadesPagamento {
  readonly estado: EstadoPagamento;
  readonly aoMudar: (estado: EstadoPagamento) => void;
  /** A loja está conectada ao provedor PIX (`pixDisponivel`); sem isso a opção PIX não aparece (RF06, RF29). */
  readonly pixDisponivel: boolean;
  readonly erroForma?: string;
  /** A recusa do servidor ao PIX (PIX_INDISPONIVEL), junto das formas de pagamento. */
  readonly avisoPix?: string;
  /** Do contrato, antes do envio, ou do servidor (TROCO_INSUFICIENTE). */
  readonly erroTroco?: string;
}

/**
 * Como o cliente paga (RF06): Dinheiro, com "troco para" opcional (seção 5.3), Cartão na
 * Entrega e, só com a loja conectada ao provedor, PIX Online; os dois primeiros aparecem em toda
 * loja (E3-3) e nenhum dos outros dois pede dado extra.
 */
export function PagamentoPedido({ estado, aoMudar, pixDisponivel, erroForma, avisoPix, erroTroco }: PropriedadesPagamento) {
  const escolherForma = (forma: FormaPagamento) => aoMudar({ ...estado, forma });
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Forma de pagamento</legend>
        <OpcaoEscolha grupo="formaPagamento" valor="dinheiro" titulo="Dinheiro" detalhe="Pague ao receber o pedido" atual={estado.forma} aoEscolher={escolherForma} focar />
        <OpcaoEscolha grupo="formaPagamento" valor="cartao_entrega" titulo="Cartão na entrega" detalhe="Na maquininha, ao receber o pedido" atual={estado.forma} aoEscolher={escolherForma} />
        {pixDisponivel && (
          <OpcaoEscolha grupo="formaPagamento" valor="pix" titulo="PIX Online" detalhe="Pague agora pelo QR Code, no próximo passo" atual={estado.forma} aoEscolher={escolherForma} />
        )}
      </fieldset>
      <AvisoErro mensagem={erroForma} />
      <AvisoErro mensagem={avisoPix} />
      {estado.forma === 'dinheiro' && (
        <CampoDinheiro
          rotulo="Troco para (opcional)"
          nome="trocoPara"
          dica="Deixe em branco se não precisar de troco."
          valor={estado.trocoPara}
          aoMudar={(texto) => aoMudar({ ...estado, trocoPara: texto })}
          erro={erroTroco}
        />
      )}
    </div>
  );
}
