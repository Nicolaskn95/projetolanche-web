'use client';

import { useId, useRef, useState } from 'react';

import { ListaVazia, SecaoCardapio } from '@/componentes/painel/cardapio/secao-cardapio';
import { TelaDoPainel } from '@/componentes/painel/tela-do-painel';
import type { ListaPlanos, Plano } from '@/contratos';
import { recarregarNoCodigo, useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { alterarAtivoPlano, criarPlano, listarPlanos } from '@/servicos/planos.servico';
import { comPlanoSalvo } from '@/utilitarios/planos';

import { FormularioPlano } from './formulario-plano';
import { LinhaPlano } from './linha-plano';

const TITULO_LISTA = 'Planos';

interface PropriedadesPlanosDaPlataforma {
  readonly planos: readonly Plano[];
  readonly acoes: AcoesRecurso<ListaPlanos>;
}

/** O cadastro de um plano novo e a lista, na ordem de cadastro em que a API a devolveu. */
function PlanosDaPlataforma({ planos, acoes: { atualizar, recarregar } }: PropriedadesPlanosDaPlataforma) {
  const idNovo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  // Cada cadastro troca o formulário por um novo, vazio e com o foco, pronto para o próximo.
  const [cadastrados, setCadastrados] = useState(0);
  const { ocupado, aviso, executar, anunciar, informarFalha } = useAcaoPorVez(
    recarregarNoCodigo('PLANO_NAO_ENCONTRADO', recarregar),
  );

  function guardar(plano: Plano) {
    atualizar((lista) => comPlanoSalvo(lista, plano));
  }

  function alterarAtivo({ id, nome, ativo }: Plano) {
    void executar(
      (token) => alterarAtivoPlano(token, id, { ativo: !ativo }),
      (salvo) => {
        guardar(salvo);
        return `${nome} agora está ${salvo.ativo ? 'ativo' : 'inativo'}.`;
      },
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
      <section
        aria-labelledby={idNovo}
        className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8 lg:sticky lg:top-6 lg:order-last"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id={idNovo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
            Novo plano
          </h2>
          <p className="max-w-prose text-base leading-relaxed text-texto-suave">
            O plano nasce ativo e aparece para o lojista assinar.
          </p>
        </div>
        <FormularioPlano
          key={cadastrados}
          nome="Novo plano"
          rotuloBotao="Cadastrar plano"
          salvar={criarPlano}
          focarAoAbrir={cadastrados > 0}
          aoConcluir={(novo) => {
            guardar(novo);
            anunciar(`${novo.nome} foi cadastrado.`);
            setCadastrados((quantidade) => quantidade + 1);
          }}
        />
      </section>

      <SecaoCardapio
        titulo="Planos cadastrados"
        descricao="Plano inativo não aparece para o lojista assinar."
        aviso={aviso}
        refTitulo={titulo}
      >
        {planos.length === 0 ? (
          <ListaVazia titulo="Nenhum plano cadastrado." texto="Cadastre o primeiro para o lojista poder assinar." />
        ) : (
          <ul aria-label={TITULO_LISTA} className="flex flex-col gap-2">
            {planos.map((plano) => (
              <LinhaPlano
                key={plano.id}
                plano={plano}
                ocupado={ocupado}
                aoAlterarAtivo={alterarAtivo}
                aoSalvar={(salvo) => {
                  guardar(salvo);
                  anunciar(`${salvo.nome} foi atualizado.`);
                }}
                aoNaoEncontrado={informarFalha}
              />
            ))}
          </ul>
        )}
      </SecaoCardapio>
    </div>
  );
}

const TEXTOS_TELA = {
  titulo: 'Planos',
  descricao: 'Os planos que o lojista pode assinar, com o valor da mensalidade.',
  textoCarregando: 'Carregando os planos…',
  tituloFalha: 'Não foi possível abrir os planos',
} as const;

/** Planos da plataforma (RF31): criar, editar, ativar e desativar. */
export function TelaPlanos() {
  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={listarPlanos}>
      {({ planos }, acoes) => <PlanosDaPlataforma acoes={acoes} planos={planos} />}
    </TelaDoPainel>
  );
}
