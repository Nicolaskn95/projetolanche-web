'use client';

import { createContext, type ReactNode, useCallback, useContext, useEffect, useEffectEvent, useRef } from 'react';

import {
  canalPainel,
  type CargaWhatsappAtualizado,
  type ConexaoWhatsapp,
  eventoPedidoAtualizadoPainel,
  eventoPedidoCanceladoAutomaticamente,
  eventoPedidoRecebido,
  eventoWhatsappAtualizado,
} from '@/contratos';
import { type AcoesRecurso, type EstadoRecurso, useRecursoDaSessao } from '@/ganchos/use-recurso-da-sessao';
import { obterWhatsapp } from '@/servicos/whatsapp.servico';
import { useSessao } from '@/sessao/provedor-sessao';

import { abrirCanal, type OuvinteEvento, ouvirEventoValidado } from './conexao-tempo-real';

/** Recurso da sessão mantido em um provedor compartilhado. */
export interface RecursoCompartilhado<T> {
  readonly estado: EstadoRecurso<T>;
  readonly tentarDeNovo: () => void;
  readonly acoes: AcoesRecurso<T>;
}

interface AssinantePainel {
  readonly reler: () => void;
  readonly ouvintes: readonly OuvinteEvento[];
}

export interface CanalPainelCompartilhado {
  readonly whatsapp: RecursoCompartilhado<ConexaoWhatsapp>;
  readonly assinar: (reler: () => void, ouvintes: readonly OuvinteEvento[]) => () => void;
}

const ContextoCanalPainel = createContext<CanalPainelCompartilhado | null>(null);

const EVENTOS_PEDIDOS = [
  eventoPedidoRecebido,
  eventoPedidoAtualizadoPainel,
  eventoPedidoCanceladoAutomaticamente,
] as const;

function notificarAssinantes(
  assinantes: ReadonlySet<AssinantePainel>,
  nomeEvento: string,
  dados: unknown,
) {
  for (const assinante of assinantes) {
    assinante.ouvintes.find((item) => item.evento.nome === nomeEvento)?.aoReceber(dados);
  }
}

function relerAssinantesDoEvento(assinantes: ReadonlySet<AssinantePainel>, nomeEvento: string) {
  for (const assinante of assinantes) {
    if (assinante.ouvintes.some((item) => item.evento.nome === nomeEvento)) {
      assinante.reler();
    }
  }
}

function CanalPainelAtivo({ tokenAcesso, children }: { readonly tokenAcesso: string; readonly children: ReactNode }) {
  const { renovar } = useSessao();
  const { estado, tentarDeNovo, acoes, definir } = useRecursoDaSessao(obterWhatsapp);
  const assinantesRef = useRef(new Set<AssinantePainel>());

  const relerTudo = useEffectEvent(() => {
    acoes.recarregar();
    for (const assinante of assinantesRef.current) {
      assinante.reler();
    }
  });
  const relerWhatsapp = useEffectEvent(() => acoes.recarregar());
  const aoAtualizarWhatsapp = useEffectEvent((carga: CargaWhatsappAtualizado) => {
    definir(carga.conexao);
    notificarAssinantes(assinantesRef.current, eventoWhatsappAtualizado.nome, carga);
  });
  const aoReceberPedido = useEffectEvent((nome: string, dados: unknown) => {
    notificarAssinantes(assinantesRef.current, nome, dados);
  });
  const aoFalharPedido = useEffectEvent((nome: string) => {
    relerAssinantesDoEvento(assinantesRef.current, nome);
  });
  const renovarSessao = useEffectEvent(() => void renovar().catch(() => undefined));

  useEffect(() => {
    const conexao = abrirCanal(canalPainel, () => ({ tokenAcesso }));
    conexao.aoSerDesconectadaPeloServidor(() => renovarSessao());
    conexao.aoConectar(() => relerTudo());
    ouvirEventoValidado(
      conexao,
      eventoWhatsappAtualizado,
      (carga) => aoAtualizarWhatsapp(carga as CargaWhatsappAtualizado),
      () => relerWhatsapp(),
    );
    for (const evento of EVENTOS_PEDIDOS) {
      ouvirEventoValidado(
        conexao,
        evento,
        (dados) => aoReceberPedido(evento.nome, dados),
        () => aoFalharPedido(evento.nome),
      );
    }
    conexao.conectar();
    return conexao.desconectar;
  }, [tokenAcesso]);

  const assinar = useCallback((reler: () => void, ouvintes: readonly OuvinteEvento[]) => {
    const assinante: AssinantePainel = { reler, ouvintes };
    assinantesRef.current.add(assinante);
    return () => {
      assinantesRef.current.delete(assinante);
    };
  }, []);

  const valor: CanalPainelCompartilhado = {
    whatsapp: { estado, tentarDeNovo, acoes },
    assinar,
  };

  return <ContextoCanalPainel.Provider value={valor}>{children}</ContextoCanalPainel.Provider>;
}

/**
 * Abre uma única conexão com o canal `/painel` por aba autenticada de lojista (seção 3.8),
 * mantém a situação do WhatsApp sincronizada (RF30, E4-1 (a)) e a compartilha com as telas.
 */
export function ProvedorTempoRealPainel({ children }: { readonly children: ReactNode }) {
  const { estado } = useSessao();
  if (estado.situacao !== 'ativa' || estado.sessao.papel !== 'lojista') {
    return <>{children}</>;
  }
  return <CanalPainelAtivo tokenAcesso={estado.sessao.tokenAcesso}>{children}</CanalPainelAtivo>;
}

/** Lê o canal `/painel` compartilhado quando o provedor do layout está presente, ou `null`. */
export function useCanalPainelCompartilhado(): CanalPainelCompartilhado | null {
  return useContext(ContextoCanalPainel);
}
