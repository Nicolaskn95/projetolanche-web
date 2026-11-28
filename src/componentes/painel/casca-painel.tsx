'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, type ReactNode, useEffect, useId, useState } from 'react';

import type { SessaoLojista } from '@/contratos';
import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import { LinkTexto } from '@/componentes/base/link-texto';
import { useContextoObrigatorio } from '@/ganchos/use-contexto-obrigatorio';
import { destinoForaDoPainel } from '@/sessao/destino-da-sessao';
import { useSessao } from '@/sessao/provedor-sessao';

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
  { href: '/painel/aparencia', rotulo: 'Aparência' },
] as const;

const ContextoSessaoLojista = createContext<SessaoLojista | null>(null);

/** Sessão do lojista dentro do painel. Só funciona dentro de `CascaPainel`. */
export function useSessaoLojista(): SessaoLojista {
  return useContextoObrigatorio(ContextoSessaoLojista, 'useSessaoLojista', 'CascaPainel');
}

function Navegacao() {
  const caminho = usePathname();
  return (
    <nav aria-label="Painel" className="-mx-1 flex gap-1 overflow-x-auto">
      {ITENS_NAVEGACAO.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={caminho === item.href ? 'page' : undefined}
          className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-texto-suave transition-colors hover:bg-borda/40 hover:text-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto aria-[current=page]:bg-texto aria-[current=page]:text-fundo"
        >
          {item.rotulo}
        </Link>
      ))}
    </nav>
  );
}

function Cabecalho({ sessao }: { readonly sessao: SessaoLojista }) {
  const { sair } = useSessao();
  const [saindo, setSaindo] = useState(false);

  function aoSair() {
    setSaindo(true);
    // A sessão local se encerra mesmo se a API falhar; o redirecionamento vem do estado.
    sair().catch(() => undefined);
  }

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
            <Botao
              variante="secundario"
              onClick={aoSair}
              textoCarregando={saindo ? 'Saindo…' : undefined}
              className="min-h-11 px-4 text-sm"
            >
              Sair
            </Botao>
          </div>
        </div>
        <Navegacao />
      </div>
    </header>
  );
}

/**
 * Faixa sob o cabeçalho enquanto a renovação da sessão não chega à API (decisão 1 da etapa 1):
 * a tela continua aberta e a renovação se repete sozinha.
 */
function AvisoSemConexao() {
  const idTitulo = useId();
  return (
    <div role="status" aria-labelledby={idTitulo} className="border-b border-erro/40 bg-erro-fundo text-erro">
      <p className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 text-sm md:px-8">
        <Girador />
        <span>
          <strong id={idTitulo} className="font-semibold">
            Sem conexão
          </strong>
          {'. '}
          Tentando reconectar sozinho. O painel continua aberto, mas o que você salvar agora pode não chegar.
        </span>
      </p>
    </div>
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
    return (
      <>
        {semConexao && <AvisoSemConexao />}
        <main className="flex flex-1 items-center justify-center px-4">
          <p role="status" className="flex items-center gap-3 text-texto-suave">
            <Girador className="size-5" />
            Abrindo o painel…
          </p>
        </main>
      </>
    );
  }

  return (
    <ContextoSessaoLojista.Provider value={estado.sessao}>
      <Cabecalho sessao={estado.sessao} />
      {semConexao && <AvisoSemConexao />}
      <FaixaQuedaWhatsapp />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8 md:py-12">
        {children}
      </main>
    </ContextoSessaoLojista.Provider>
  );
}
