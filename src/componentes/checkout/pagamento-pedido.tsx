'use client';

import { useEffect, useRef } from 'react';

import type { EstadoPagamento } from '@/checkout/pagamento';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { CampoCpf, CampoDinheiro } from '@/componentes/base/campo-mascarado';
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
  /** O provedor PIX da plataforma pede o CPF de quem paga (`pixExigeCpf`, RF04, R5-5). */
  readonly pixExigeCpf: boolean;
  /** Do contrato, antes do envio, ou do servidor (CPF_PAGADOR_OBRIGATORIO). */
  readonly erroCpf?: string;
  /** Um objeto novo a cada "Finalizar": com erro no CPF, o foco volta ao campo mesmo se a mensagem for a mesma. */
  readonly tentativas: object;
}

/**
 * Como o cliente paga (RF06): Dinheiro, com "troco para" opcional (seção 5.3), Cartão na
 * Entrega e, só com a loja conectada ao provedor, PIX Online; os dois primeiros aparecem em toda
 * loja (E3-3) e só o PIX pede dado extra, o CPF, quando o provedor da plataforma o exige (R5-5); os outros não.
 */
export function PagamentoPedido({ estado, aoMudar, pixDisponivel, erroForma, avisoPix, erroTroco, pixExigeCpf, erroCpf, tentativas }: PropriedadesPagamento) {
  const campoCpf = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (erroCpf !== undefined) {
      campoCpf.current?.focus();
    }
  }, [erroCpf, tentativas]);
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
      {estado.forma === 'pix' && pixExigeCpf && (
        <CampoCpf
          rotulo="CPF"
          nome="cpf"
          dica="O serviço de pagamento desta loja pede o CPF de quem paga o PIX. Ele não fica guardado."
          valor={estado.cpf}
          aoMudar={(texto) => aoMudar({ ...estado, cpf: texto })}
          erro={erroCpf}
          referencia={campoCpf}
        />
      )}
    </div>
  );
}
