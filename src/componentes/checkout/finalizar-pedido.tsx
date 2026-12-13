'use client';

import { useId } from 'react';

import type { DadosConcluidos, ErrosPedido, MotivoBloqueio, SituacaoEnvio } from '@/checkout/pedido';
import { LinkTexto } from '@/componentes/base/link-texto';
import { Girador } from '@/componentes/base/girador';
import { AvisoLojaIndisponivel, type DisponibilidadeLoja } from '@/componentes/cardapio/aviso-loja-indisponivel';
import { ESTILO_ACAO_LOJA, FOCO_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { LojaPublica } from '@/contratos';
import { CAMINHO_POLITICA_PRIVACIDADE, ROTULO_LINK_POLITICA_PRIVACIDADE } from '@/contratos/comum/politica-privacidade';
import { formatarCentavos } from '@/utilitarios/dinheiro';

interface PropriedadesFinalizar {
  readonly slug: string;
  readonly situacao: SituacaoEnvio;
  readonly loja: DisponibilidadeLoja & Pick<LojaPublica, 'whatsappConectado'>;
  readonly enviando: boolean;
  readonly erros: Pick<ErrosPedido, 'geral' | 'tentarDeNovo'>;
  readonly aoFinalizar: (dados: DadosConcluidos) => void;
}

/**
 * O botão "Finalizar pedido" e, quando ele não pode ser usado, o motivo à vista (RF20, RF25,
 * RF04). Desabilitado também durante o envio (RNF10). A recusa do servidor aparece logo acima;
 * sem resposta dele, "Tentar de novo" reenvia o mesmo pedido.
 */
export function FinalizarPedido({ slug, situacao, loja, enviando, erros, aoFinalizar }: PropriedadesFinalizar) {
  const idMotivo = useId();
  const finalizar = situacao.pode ? () => aoFinalizar(situacao.dados) : undefined;
  return (
    <div className="flex flex-col gap-4">
      {erros.geral !== undefined && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-erro/40 bg-erro-fundo px-4 py-3 text-sm leading-relaxed text-erro">
          <p className="font-medium">{erros.geral}</p>
          {erros.tentarDeNovo && finalizar && (
            <button
              type="button"
              disabled={enviando}
              onClick={finalizar}
              className={`inline-flex min-h-11 items-center self-start rounded-full border border-current px-5 font-semibold hover:bg-erro/10 disabled:cursor-not-allowed disabled:opacity-60 ${FOCO_LOJA}`}
            >
              Tentar de novo
            </button>
          )}
        </div>
      )}
      {!situacao.pode && (
        <div id={idMotivo}>
          <TextoDoMotivo motivo={situacao.motivo} loja={loja} />
        </div>
      )}
      <AvisoDeMensagens slug={slug} whatsappConectado={loja.whatsappConectado} />
      <button
        type="button"
        disabled={!situacao.pode || enviando}
        aria-describedby={situacao.pode ? undefined : idMotivo}
        onClick={finalizar}
        className={`${ESTILO_ACAO_LOJA} min-h-14 w-full text-lg`}
      >
        {enviando ? (
          <>
            <Girador />
            Enviando o pedido…
          </>
        ) : (
          'Finalizar pedido'
        )}
      </button>
    </div>
  );
}

/** O aviso de mensagens só com o WhatsApp da loja conectado (R6-10); o link da política aparece sempre (RNF09). */
function AvisoDeMensagens({ slug, whatsappConectado }: { readonly slug: string; readonly whatsappConectado: boolean }) {
  return (
    <p className="text-sm leading-relaxed text-texto-suave">
      {whatsappConectado && 'Você vai receber mensagens sobre este pedido no WhatsApp informado. '}
      <LinkTexto href={`/${slug}/${CAMINHO_POLITICA_PRIVACIDADE}`} className="inline-flex min-h-11 items-center">
        {ROTULO_LINK_POLITICA_PRIVACIDADE}
      </LinkTexto>
    </p>
  );
}

function TextoDoMotivo({ motivo, loja }: { readonly motivo: MotivoBloqueio; readonly loja: DisponibilidadeLoja }) {
  if (motivo.tipo === 'loja') {
    return <AvisoLojaIndisponivel disponibilidade={loja} />;
  }
  if (motivo.tipo === 'minimo') {
    return (
      <p className="text-sm leading-relaxed">
        <strong className="font-semibold">
          Faltam {formatarCentavos(motivo.falta)} para o pedido mínimo de {formatarCentavos(motivo.minimo)}.
        </strong>{' '}
        A retirada na loja não tem mínimo.
      </p>
    );
  }
  if (motivo.tipo === 'cupom') {
    return <p className="text-sm text-texto-suave">Conferindo o cupom de desconto antes de finalizar.</p>;
  }
  return <p className="text-sm text-texto-suave">Preencha seus dados e a entrega para finalizar.</p>;
}
