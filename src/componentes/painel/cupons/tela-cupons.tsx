'use client';

import { useId, useRef, useState } from 'react';

import type { Cupom, ListaCupons } from '@/contratos';
import { recarregarNoCodigo, useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { alterarAtivoCupom, criarCupom, excluirCupom, listarCupons } from '@/servicos/cupons.servico';
import { comCupomSalvo, semCupom } from '@/utilitarios/cupons';
import { dataDeHoje } from '@/utilitarios/data-de-hoje';

import { ListaVazia, SecaoCardapio } from '../cardapio/secao-cardapio';
import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';
import { FormularioCupom } from './formulario-cupom';
import { LinhaCupom } from './linha-cupom';

const TITULO_LISTA = 'Cupons da loja';

interface PropriedadesCuponsDaLoja {
  readonly hoje: string;
  readonly cupons: readonly Cupom[];
  readonly acoes: AcoesRecurso<ListaCupons>;
}

/** Os vouchers da loja e o cadastro de um cupom novo, na ordem em que a API devolve a lista. */
function CuponsDaLoja({ hoje, cupons, acoes: { atualizar, recarregar } }: PropriedadesCuponsDaLoja) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const idNovo = useId();
  // Cada cadastro troca o formulário por um novo, vazio e com o foco, pronto para o próximo.
  const [cadastrados, setCadastrados] = useState(0);
  const { ocupado, aviso, executar, anunciar, informarFalha } = useAcaoPorVez(
    recarregarNoCodigo('CUPOM_NAO_ENCONTRADO', recarregar),
  );

  function guardar(cupom: Cupom) {
    atualizar((lista) => comCupomSalvo(lista, cupom));
  }

  function alterarAtivo({ id, codigo, ativo }: Cupom) {
    void executar(
      (token) => alterarAtivoCupom(token, id, { ativo: !ativo }),
      (salvo) => {
        guardar(salvo);
        return `${codigo} agora está ${salvo.ativo ? 'ativo' : 'inativo'}.`;
      },
    );
  }

  async function excluir(cupom: Cupom) {
    const excluido = await executar(
      (token) => excluirCupom(token, cupom.id),
      () => {
        atualizar((lista) => semCupom(lista, cupom.id));
        return `${cupom.codigo} foi excluído.`;
      },
    );
    if (excluido) {
      // O título está na tela sempre que a lista está: a ref nunca é nula aqui.
      titulo.current!.focus();
    }
    return excluido;
  }

  return (
    <AreaAlteravel>
      <div className="flex flex-col gap-6 lg:gap-8">
        <SecaoCardapio
          titulo={TITULO_LISTA}
          descricao="Desativar ou excluir um cupom não muda os pedidos já feitos com ele."
          aviso={aviso}
          refTitulo={titulo}
        >
          {cupons.length === 0 ? (
            <ListaVazia titulo="Nenhum cupom cadastrado." texto="Cadastre o primeiro para oferecer desconto no checkout." />
          ) : (
            <ul aria-label={TITULO_LISTA} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {cupons.map((cupom) => (
                <LinhaCupom
                  key={cupom.id}
                  cupom={cupom}
                  hoje={hoje}
                  ocupado={ocupado}
                  aoAlterarAtivo={alterarAtivo}
                  aoSalvar={(salvo) => {
                    guardar(salvo);
                    anunciar(`${salvo.codigo} foi atualizado.`);
                  }}
                  aoExcluir={excluir}
                  aoNaoEncontrado={informarFalha}
                />
              ))}
            </ul>
          )}
        </SecaoCardapio>

        <section
          aria-labelledby={idNovo}
          className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
        >
          <div className="flex flex-col gap-1.5">
            <h2 id={idNovo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
              Novo cupom
            </h2>
            <p className="max-w-prose text-base leading-relaxed text-texto-suave">
              O cliente digita o código no checkout. O cupom nasce ativo e só vale para um cupom por pedido.
            </p>
          </div>
          <FormularioCupom
            key={cadastrados}
            nome="Novo cupom"
            rotuloBotao="Cadastrar cupom"
            salvar={criarCupom}
            focarAoAbrir={cadastrados > 0}
            aoConcluir={(novo) => {
              guardar(novo);
              anunciar(`${novo.codigo} foi cadastrado.`);
              setCadastrados((quantidade) => quantidade + 1);
            }}
          />
        </section>
      </div>
    </AreaAlteravel>
  );
}

const TEXTOS_TELA = {
  titulo: 'Cupons',
  descricao: 'Os códigos de desconto da loja e quantas vezes cada um foi usado.',
  textoCarregando: 'Carregando os cupons…',
  tituloFalha: 'Não foi possível abrir os cupons',
} as const;

/** Cupons da loja (RF27): vouchers, cadastro, edição, ativar e desativar, e exclusão com confirmação. */
export function TelaCupons({ agora = () => new Date() }: { readonly agora?: () => Date }) {
  const [hoje] = useState(() => dataDeHoje(agora()));
  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={listarCupons}>
      {(lista, acoes) => <CuponsDaLoja hoje={hoje} cupons={lista.cupons} acoes={acoes} />}
    </TelaDoPainel>
  );
}
