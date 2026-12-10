'use client';

import { useId, useRef, useState } from 'react';

import type { Entregador, ListaEntregadores } from '@/contratos';
import { recarregarNoCodigo, useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { alterarAtivoEntregador, criarEntregador, listarEntregadores } from '@/servicos/entregadores.servico';
import { comItemSalvo } from '@/utilitarios/lista';

import { ListaVazia, SecaoCardapio } from '../cardapio/secao-cardapio';
import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';
import { FormularioEntregador } from './formulario-entregador';
import { EntregasNoPeriodo } from './entregas-no-periodo';
import { LinhaEntregador } from './linha-entregador';

const TITULO_LISTA = 'Entregadores da loja';

interface PropriedadesEntregadoresDaLoja {
  readonly agora: () => Date;
  readonly entregadores: readonly Entregador[];
  readonly acoes: AcoesRecurso<ListaEntregadores>;
}

/** O cadastro de um entregador novo e a lista, na ordem de cadastro em que a API a devolveu. */
function EntregadoresDaLoja({ agora, entregadores, acoes: { atualizar, recarregar } }: PropriedadesEntregadoresDaLoja) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const idNovo = useId();
  // Cada cadastro troca o formulário por um novo, vazio e com o foco, pronto para o próximo.
  const [cadastrados, setCadastrados] = useState(0);
  // Criar ou editar um entregador muda a contagem do período: a versão faz a seção lê-la de novo.
  const [versaoContagem, setVersaoContagem] = useState({});
  const { ocupado, aviso, executar, anunciar, informarFalha } = useAcaoPorVez(
    recarregarNoCodigo('ENTREGADOR_NAO_ENCONTRADO', recarregar),
  );

  function guardar(entregador: Entregador) {
    atualizar((lista) => ({ entregadores: comItemSalvo(lista.entregadores, entregador) }));
  }

  function guardarEContar(entregador: Entregador) {
    guardar(entregador);
    setVersaoContagem({});
  }

  function alterarAtivo({ id, nome, ativo }: Entregador) {
    void executar(
      (token) => alterarAtivoEntregador(token, id, { ativo: !ativo }),
      (salvo) => {
        guardar(salvo);
        return `${nome} agora está ${salvo.ativo ? 'ativo' : 'inativo'}.`;
      },
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
      <AreaAlteravel className="lg:sticky lg:top-22 lg:order-last">
      <section
        aria-labelledby={idNovo}
        className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id={idNovo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
            Novo entregador
          </h2>
          <p className="max-w-prose text-base leading-relaxed text-texto-suave">
            Cadastre o motoboy com o WhatsApp dele. Ele nasce ativo e já pode ser escolhido ao despachar um pedido.
          </p>
        </div>
        <FormularioEntregador
          key={cadastrados}
          nome="Novo entregador"
          rotuloBotao="Cadastrar entregador"
          salvar={criarEntregador}
          focarAoAbrir={cadastrados > 0}
          aoConcluir={(novo) => {
            guardarEContar(novo);
            anunciar(`${novo.nome} foi cadastrado.`);
            setCadastrados((quantidade) => quantidade + 1);
          }}
        />
      </section>
      </AreaAlteravel>

      <div className="flex flex-col gap-6">
        <EntregasNoPeriodo agora={agora} versao={versaoContagem} />
        <AreaAlteravel>
        <SecaoCardapio
        titulo={TITULO_LISTA}
        descricao="Só entregador ativo aparece para ser escolhido ao despachar. Desativar não muda pedido algum."
        aviso={aviso}
        refTitulo={titulo}
      >
        {entregadores.length === 0 ? (
          <ListaVazia titulo="Nenhum entregador cadastrado." texto="Cadastre o primeiro para despachar pedidos com ele." />
        ) : (
          <ul aria-label={TITULO_LISTA} className="flex flex-col gap-2">
            {entregadores.map((entregador) => (
              <LinhaEntregador
                key={entregador.id}
                entregador={entregador}
                ocupado={ocupado}
                aoAlterarAtivo={alterarAtivo}
                aoSalvar={(salvo) => {
                  guardarEContar(salvo);
                  anunciar(`${salvo.nome} foi atualizado.`);
                }}
                aoNaoEncontrado={informarFalha}
              />
            ))}
          </ul>
        )}
        </SecaoCardapio>
        </AreaAlteravel>
      </div>
    </div>
  );
}

const TEXTOS_TELA = {
  titulo: 'Entregadores',
  descricao: 'Os motoboys da loja e quem pode receber os pedidos para entrega.',
  textoCarregando: 'Carregando os entregadores…',
  tituloFalha: 'Não foi possível abrir os entregadores',
} as const;

/** Entregadores da loja (RF28): cadastro, edição, ativar e desativar, e a contagem de entregas no período. */
export function TelaEntregadores({ agora = () => new Date() }: { readonly agora?: () => Date }) {
  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={listarEntregadores}>
      {(lista, acoes) => <EntregadoresDaLoja agora={agora} entregadores={lista.entregadores} acoes={acoes} />}
    </TelaDoPainel>
  );
}
