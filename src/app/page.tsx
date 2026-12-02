import type { Metadata } from 'next';

import { CabecalhoSite } from '@/componentes/site/cabecalho-site';
import { RodapeSite } from '@/componentes/site/rodape-site';
import { SecaoComoFunciona } from '@/componentes/site/secao-como-funciona';
import { SecaoDemonstracao } from '@/componentes/site/secao-demonstracao';
import { SecaoPlanos } from '@/componentes/site/secao-planos';
import { SecaoRecursos } from '@/componentes/site/secao-recursos';
import { SecaoTopo } from '@/componentes/site/secao-topo';

const TITULO = 'PagMenu — Cardápio digital para lanchonetes';
const DESCRICAO =
  'Seu cardápio digital num link só. O cliente pede pelo celular e você acompanha tudo no painel Kanban com avisos pelo WhatsApp.';

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    type: 'website',
    locale: 'pt_BR',
  },
};

/** Página inicial de apresentação do PagMenu. */
export default function PaginaInicial() {
  return (
    <div className="flex min-h-full flex-col bg-site-fundo text-site-texto">
      <CabecalhoSite />
      <main className="flex-1">
        <SecaoTopo />
        <SecaoComoFunciona />
        <SecaoRecursos />
        <SecaoDemonstracao />
        <SecaoPlanos />
      </main>
      <RodapeSite />
    </div>
  );
}
