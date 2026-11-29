'use client';

import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, useEffect } from 'react';

import type { SessaoLojista } from '@/contratos';
import { LinkTexto } from '@/componentes/base/link-texto';
import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';
import { destinoForaDoPainel } from '@/sessao/destino-da-sessao';
import { useSessao } from '@/sessao/provedor-sessao';

import { AvisoSemConexao, BotaoSair, EsperaDaCasca, NavegacaoDaCasca } from './casca-comum';
import { FaixaAssinatura } from './faixa-assinatura';
import { FaixaQuedaWhatsapp } from './faixa-queda-whatsapp';

/** Páginas do painel na navegação. As próximas fatias acrescentam as suas aqui. */
const ITENS_NAVEGACAO = [
  { href: '/painel', rotulo: 'Início' },
  { href: '/painel/pedidos', rotulo: 'Pedidos' },
  { href: '/painel/cardapio', rotulo: 'Cardápio' },
  { href: '/painel/loja', rotulo: 'Loja' },
  { href: '/painel/entrega', rotulo: 'Entrega' },
  { href: '/painel/pagamentos', rotulo: 'Pagamentos' },
  { href: '/painel/entregadores', rotulo: 'Entregadores' },
  { href: '/painel/cupons', rotulo: 'Cupons' },
  { href: '/painel/clientes', rotulo: 'Clientes' },
  { href: '/painel/whatsapp', rotulo: 'WhatsApp' },
  { href: '/painel/assinatura', rotulo: 'Assinatura' },
  { href: '/painel/aparencia', rotulo: 'Aparência' },
] as const;

const ContextoSessaoLojista = createContext<SessaoLojista | null>(null);

/** Sessão do lojista dentro do painel. Só funciona dentro de `CascaPainel`. */
export function useSessaoLojista(): SessaoLojista {
  return useContextoObrigatorio(ContextoSessaoLojista, 'useSessaoLojista', 'CascaPainel');
}

function Cabecalho({ sessao }: { readonly sessao: SessaoLojista }) {
  return (
    <header className="border-b border-borda bg-superficie">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-8 md:px-8">
        <div className="flex items-center justify-between gap-4 md:contents">
          <div className="min-w-0">
            <p className="truncate font-titulo text-lg font-bold">{sessao.loja.nome}</p>
            <LinkTexto
              href={`/${sessao.loja.slug}`}
              target="_blank"
              rel="noopener"
              className="text-sm font-medium text-texto-suave"
            >
              Ver meu cardápio{' '}
              <span className="sr-only">(abre em nova aba)</span>
            </LinkTexto>
          </div>
          <div className="md:order-last md:ml-auto">
            <BotaoSair />
          </div>
        </div>
        <NavegacaoDaCasca itens={ITENS_NAVEGACAO} rotulo="Painel" />
      </div>
    </header>
  );
}

/**
 * Casca do painel do lojista: espera a sessão, leva quem não tem sessão de lojista para o
 * lugar certo e mostra o cabeçalho com a loja, a navegação e a saída, e o aviso de sem conexão.
 */
export function CascaPainel({ children }: { readonly children: ReactNode }) {
  const { estado } = useSessao();
  const roteador = useRouter();
  const destino = destinoForaDoPainel(estado);

  useEffect(() => {
    if (destino) {
      roteador.replace(destino);
    }
  }, [destino, roteador]);

  const semConexao = estado.situacao !== 'encerrada' && estado.semConexao;

  if (estado.situacao !== 'ativa' || estado.sessao.papel !== 'lojista') {
    return <EsperaDaCasca texto="Abrindo o painel…" semConexao={semConexao} continuaAberta="O painel continua aberto" />;
  }

  return (
    <ContextoSessaoLojista.Provider value={estado.sessao}>
      <Cabecalho sessao={estado.sessao} />
      {semConexao && <AvisoSemConexao continuaAberta="O painel continua aberto" />}
      <FaixaAssinatura />
      <FaixaQuedaWhatsapp />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8 md:py-12">
        {children}
      </main>
    </ContextoSessaoLojista.Provider>
  );
}
