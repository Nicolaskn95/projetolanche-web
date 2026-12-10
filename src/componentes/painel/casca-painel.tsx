"use client";

import { useRouter } from "next/navigation";
import { createContext, type ReactNode, useEffect } from "react";

import type { SessaoLojista } from "@/contratos";
import { useContextoObrigatorio } from "@/ganchos/use-contexto-obrigatorio";
import { destinoForaDoPainel } from "@/sessao/destino-da-sessao";
import { useTelaLarga } from "@/ganchos/use-tela-larga";
import { useSessao } from "@/sessao/provedor-sessao";
import { ProvedorNotificacao } from "@/tempo-real/provedor-notificacao";
import { ProvedorSom } from "@/tempo-real/provedor-som";

import { AlertaPedidoNovo } from "./alerta-pedido-novo";
import { AvisoSom } from "./aviso-som";
import { BarraDeCima, BarraLateral, BarraSuperior } from "./barra-lateral";
import { AvisoSemConexao, EsperaDaCasca } from "./casca-comum";
import { FaixaAssinatura } from "./faixa-assinatura";
import { FaixaQuedaWhatsapp } from "./faixa-queda-whatsapp";
import { useIdentidadeLoja } from "./loja-do-painel";

/** Páginas do painel na navegação. As próximas fatias acrescentam as suas aqui. */
const ITENS_NAVEGACAO = [
  { href: "/painel", rotulo: "Início" },
  { href: "/painel/pedidos", rotulo: "Pedidos" },
  { href: "/painel/cardapio", rotulo: "Cardápio" },
  { href: "/painel/loja", rotulo: "Loja" },
  { href: "/painel/entrega", rotulo: "Entrega" },
  { href: "/painel/pagamentos", rotulo: "Pagamentos" },
  { href: "/painel/entregadores", rotulo: "Entregadores" },
  { href: "/painel/cupons", rotulo: "Cupons" },
  { href: "/painel/clientes", rotulo: "Clientes" },
  { href: "/painel/whatsapp", rotulo: "WhatsApp" },
  { href: "/painel/assinatura", rotulo: "Assinatura" },
  { href: "/painel/aparencia", rotulo: "Aparência" },
  { href: "/painel/perfil", rotulo: "Perfil" },
] as const;

const ContextoSessaoLojista = createContext<SessaoLojista | null>(null);

/** Sessão do lojista dentro do painel. Só funciona dentro de `CascaPainel`. */
export function useSessaoLojista(): SessaoLojista {
  return useContextoObrigatorio(
    ContextoSessaoLojista,
    "useSessaoLojista",
    "CascaPainel",
  );
}

/** Barra lateral em tablet e desktop; barra de cima com gaveta no celular. */
function Navegacao({ sessao }: { readonly sessao: SessaoLojista }) {
  const larga = useTelaLarga();
  const { nome, logoUrl } = useIdentidadeLoja(sessao.loja.nome);
  const Barra = larga ? BarraLateral : BarraSuperior;
  return (
    <Barra
      destinos={ITENS_NAVEGACAO}
      nomeLoja={nome}
      logoUrl={logoUrl}
      slugLoja={sessao.loja.slug}
    />
  );
}

/** Faixa de cima da coluna de conteúdo em tablet e desktop; no celular o avatar fica na barra do menu. */
function FaixaDeCima({ nomeDaSessao }: { readonly nomeDaSessao: string }) {
  const larga = useTelaLarga();
  const { nome, logoUrl } = useIdentidadeLoja(nomeDaSessao);
  if (!larga) {
    return null;
  }
  return <BarraDeCima nomeLoja={nome} logoUrl={logoUrl} />;
}

/** Rolar até um alvo o deixa abaixo da barra fixa de 64 px, com respiro (R4-17); a regra existe só com o painel aberto. */
const REGRA_RESERVA_DA_BARRA = "html{scroll-padding-top:5.5rem}";

/**
 * Casca do painel do lojista: espera a sessão, leva quem não tem sessão de lojista para o
 * lugar certo e mostra a navegação (barra lateral ou gaveta), a loja e a saída, e o aviso de sem conexão.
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

  const semConexao = estado.situacao !== "encerrada" && estado.semConexao;

  if (estado.situacao !== "ativa" || estado.sessao.papel !== "lojista") {
    return (
      <EsperaDaCasca
        texto="Abrindo o painel…"
        semConexao={semConexao}
        continuaAberta="O painel continua aberto"
      />
    );
  }

  return (
    <ContextoSessaoLojista.Provider value={estado.sessao}>
      <ProvedorSom>
       <ProvedorNotificacao>
        <AlertaPedidoNovo />
        <style>{REGRA_RESERVA_DA_BARRA}</style>
        <div className="flex min-h-dvh flex-col md:flex-row">
          <Navegacao sessao={estado.sessao} />
          <div className="flex min-w-0 flex-1 flex-col">
            <FaixaDeCima nomeDaSessao={estado.sessao.loja.nome} />
            {semConexao && (
              <AvisoSemConexao continuaAberta="O painel continua aberto" />
            )}
            <FaixaAssinatura />
            <FaixaQuedaWhatsapp />
            <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8 md:py-12">
              <AvisoSom />
              {children}
            </main>
          </div>
        </div>
       </ProvedorNotificacao>
      </ProvedorSom>
    </ContextoSessaoLojista.Provider>
  );
}
