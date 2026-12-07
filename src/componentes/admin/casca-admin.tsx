'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';

import { AvisoSemConexao, BotaoSair, EsperaDaCasca, type ItemNavegacao, NavegacaoDaCasca } from '@/componentes/painel/casca-comum';
import { urlPainelErros } from '@/configuracao/painel-erros';
import { destinoForaDaAdministracao } from '@/sessao/destino-da-sessao';
import { ProvedorSessao, useSessao } from '@/sessao/provedor-sessao';

/** Páginas da administração na navegação. As próximas fatias acrescentam as suas aqui. */
const ITENS_NAVEGACAO = [
  { href: '/admin', rotulo: 'Início' },
  { href: '/admin/lojas', rotulo: 'Lojas' },
  { href: '/admin/planos', rotulo: 'Planos' },
  { href: '/admin/pix', rotulo: 'PIX' },
  { href: '/admin/perfil', rotulo: 'Perfil' },
] as const;

/** Itens da navegação; "Erros" só existe com o endereço do GlitchTip configurado (F55). */
function itensDaNavegacao(): readonly ItemNavegacao[] {
  const urlErros = urlPainelErros();
  return urlErros
    ? [...ITENS_NAVEGACAO, { href: urlErros, rotulo: 'Erros', externo: { rotuloAcessivel: 'Erros (abre o GlitchTip em outra aba)' } }]
    : ITENS_NAVEGACAO;
}

function Cabecalho() {
  return (
    <header className="border-t-4 border-b border-t-texto border-b-borda bg-superficie">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-8 md:px-8">
        <div className="flex items-center justify-between gap-4 md:contents">
          <p className="font-titulo text-lg font-bold">Administração da plataforma</p>
          <div className="md:order-last md:ml-auto">
            <BotaoSair />
          </div>
        </div>
        <NavegacaoDaCasca itens={itensDaNavegacao()} rotulo="Administração" />
      </div>
    </header>
  );
}

/**
 * Casca da administração do Super Admin (RF14, RNF03): espera a sessão, leva quem não tem
 * sessão de Super Admin para o lugar certo e mostra a navegação, a saída e o aviso de sem
 * conexão. Usa a identidade da plataforma, não a cor de loja.
 */
export function CascaAdmin({ children }: { readonly children: ReactNode }) {
  const { estado } = useSessao();
  const roteador = useRouter();
  const destino = destinoForaDaAdministracao(estado);

  useEffect(() => {
    if (destino) {
      roteador.replace(destino);
    }
  }, [destino, roteador]);

  const semConexao = estado.situacao !== 'encerrada' && estado.semConexao;

  if (estado.situacao !== 'ativa' || estado.sessao.papel !== 'super_admin') {
    return <EsperaDaCasca texto="Abrindo a administração…" semConexao={semConexao} continuaAberta="A administração continua aberta" />;
  }

  return (
    <>
      <Cabecalho />
      {semConexao && <AvisoSemConexao continuaAberta="A administração continua aberta" />}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8 md:py-12">{children}</main>
    </>
  );
}

/** A administração inteira: o provedor da sessão e a casca (usada pelo layout de `/admin`). */
export function AreaAdmin({ children }: { readonly children: ReactNode }) {
  return (
    <ProvedorSessao>
      <CascaAdmin>{children}</CascaAdmin>
    </ProvedorSessao>
  );
}
