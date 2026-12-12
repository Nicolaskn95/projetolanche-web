import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import type { EntregaPedidoEntrada, LojaPublica } from '@/contratos';

import { entregaVigente, taxaDoResumo } from './entrega';
import { taxaDoRaio } from './entrega-raio';
import type { EnderecoLembrado } from './registro-cliente';
import { useEntrega } from './use-entrega';
import { useEntregaRaio } from './use-entrega-raio';

/**
 * Toda a entrega do checkout (RF05, RF16, RF20): o modo bairro e o modo raio lado a lado, a entrega concluída, os
 * avisos do servidor e a taxa do resumo. A loja pode trocar de modo com a tela aberta (MODO_ENTREGA_DIFERENTE,
 * S6-14): o texto do bairro segue para o raio e o cliente escolhe de novo.
 */
export function useEntregaDoCheckout(loja: Pick<LojaPublica, 'slug' | 'modoEntrega'>, enderecos: readonly EnderecoLembrado[]) {
  const router = useRouter();
  const [entregaConcluida, setEntregaConcluida] = useState<EntregaPedidoEntrada | null>(null);
  const [avisoBairro, setAvisoBairro] = useState<string | null>(null);
  const [modoMudou, setModoMudou] = useState(false);
  const aoModoDiferente = () => {
    router.refresh();
    aoModoMudar();
  };
  const entrega = useEntrega(loja.slug, enderecos, aoModoDiferente);
  const raio = useEntregaRaio(loja.slug, enderecos, aoModoDiferente);
  // Quem avisa da troca de modo (a consulta do CEP, o envio) foi criado em outra renderização: lê o texto de agora.
  const textoDigitado = useRef(entrega.estado);
  useEffect(() => {
    textoDigitado.current = entrega.estado;
  });
  const noRaio = loja.modoEntrega === 'raio';
  const taxaDaFaixa = taxaDoRaio(raio.estado);

  function aoModoMudar() {
    if (!noRaio) {
      raio.semear(textoDigitado.current);
    }
    entrega.escolherTipo(null);
    setModoMudou(true);
    setEntregaConcluida(null);
  }

  return {
    entrega,
    raio,
    avisoBairro,
    modoMudou,
    taxa: taxaDoResumo(entrega.estado, loja.modoEntrega, taxaDaFaixa),
    concluida: entregaVigente(entregaConcluida, entrega.estado, loja.modoEntrega, taxaDaFaixa),
    aoModoMudar,
    /** Depois do passo (ou `null` para alterá-lo): some o aviso da troca de modo e o do bairro. */
    concluir(nova: EntregaPedidoEntrada | null) {
      setAvisoBairro(null);
      setModoMudou(false);
      setEntregaConcluida(nova);
    },
    /** A taxa mudou (TAXA_ENTREGA_ALTERADA, p23): consulta de novo, pelo CEP ou pelo mesmo pino. */
    aoTaxaAlterada: noRaio ? raio.recalcular : entrega.recarregarTaxa,
    /** O servidor recusou o endereço (BAIRRO_NAO_ATENDIDO, ENDERECO_FORA_DO_RAIO, RF20): só a Retirada fica. */
    aoEnderecoRecusado(mensagem: string) {
      if (noRaio) {
        raio.marcarForaDoRaio(mensagem);
      } else {
        setAvisoBairro(mensagem);
      }
      setEntregaConcluida(null);
    },
  };
}
