'use client';

import { type FormEvent, useId, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTextoLongo } from '@/componentes/base/campo-texto-longo';
import { Folha, fecharFolha } from '@/componentes/base/folha';
import { type MotivoPedidoEntrada, motivoPedidoEntradaSchema, TAMANHO_MAXIMO_MOTIVO } from '@/contratos';
import type { Encerramento } from '@/ganchos/use-acoes-pedidos';

/** O que muda entre recusar e cancelar: o título, o botão e o texto enquanto envia. */
const TEXTOS = {
  recusa: { titulo: 'Recusar o pedido', botao: 'Recusar pedido', enviando: 'Recusando…' },
  cancelamento: { titulo: 'Cancelar o pedido', botao: 'Cancelar pedido', enviando: 'Cancelando…' },
} as const;

interface PropriedadesDialogoMotivo {
  readonly numero: number;
  readonly tipo: Encerramento;
  /** O pedido tem PIX pago: o valor volta ao cliente por estorno (RF26). */
  readonly comEstorno: boolean;
  /**
   * O envio deste motivo está em andamento. (Com outra ação do Kanban em andamento os botões que
   * abrem o diálogo estão travados, então aqui `ocupado` é sempre o próprio envio.)
   */
  readonly ocupado: boolean;
  /** Erro da última ação do Kanban; o diálogo só o mostra depois do próprio envio. */
  readonly erro: string | undefined;
  /** Envia o motivo já validado. */
  readonly aoEnviar: (entrada: MotivoPedidoEntrada) => void;
  readonly aoFechar: () => void;
}

/**
 * O motivo da recusa ou do cancelamento, que vai para o cliente (RF26), num modal: validado pelo
 * esquema do contrato antes do envio. Com falha, continua aberto com o que foi digitado; com
 * sucesso, o pedido sai do Kanban e o diálogo com ele.
 */
export function DialogoMotivo({ numero, tipo, comEstorno, ocupado, erro, aoEnviar, aoFechar }: PropriedadesDialogoMotivo) {
  const idTitulo = useId();
  const textos = TEXTOS[tipo];
  const [erroMotivo, setErroMotivo] = useState<string>();
  const [enviado, setEnviado] = useState(false);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const campo = evento.currentTarget.elements.namedItem('motivo') as HTMLTextAreaElement;
    const resultado = motivoPedidoEntradaSchema.safeParse({ motivo: campo.value });
    if (!resultado.success) {
      setErroMotivo(resultado.error.issues[0].message);
      campo.focus();
      return;
    }
    setErroMotivo(undefined);
    setEnviado(true);
    aoEnviar(resultado.data);
  }

  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <form noValidate onSubmit={enviar} className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-1.5">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            {textos.titulo} #{numero}
          </h2>
          <p className="text-texto-suave">O motivo é enviado ao cliente.</p>
          {comEstorno && <p className="font-semibold">O valor será estornado ao cliente automaticamente.</p>}
        </div>
        <AvisoErro mensagem={enviado && !ocupado ? erro : undefined} />
        <CampoTextoLongo
          rotulo="Motivo"
          nome="motivo"
          maxLength={TAMANHO_MAXIMO_MOTIVO}
          dica={`Até ${TAMANHO_MAXIMO_MOTIVO} caracteres.`}
          erro={erroMotivo}
          autoFocus
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha}>
            Voltar
          </Botao>
          <Botao
            type="submit"
            variante="perigo"
            textoCarregando={ocupado ? textos.enviando : undefined}
          >
            {textos.botao}
          </Botao>
        </div>
      </form>
    </Folha>
  );
}
