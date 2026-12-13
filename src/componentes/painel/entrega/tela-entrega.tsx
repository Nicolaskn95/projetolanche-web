'use client';

import { useId, useRef, useState } from 'react';

import type { ConfiguracaoEntrega, ListaZonasEntrega, ZonaEntrega } from '@/contratos';
import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { criarZonaEntrega, excluirZonaEntrega, listarZonasEntrega, obterConfiguracaoEntrega } from '@/servicos/entregas.servico';
import { comZonaSalva, nomeDaZona, semZona } from '@/utilitarios/zonas-entrega';

import { ListaVazia, SecaoCardapio } from '../cardapio/secao-cardapio';
import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';
import { FormularioZona } from './formulario-zona';
import { LinhaZona } from './linha-zona';
import { SecaoFaixasEntrega } from './secao-faixas-entrega';
import { SecaoModoEntrega } from './secao-modo-entrega';

const TITULO_LISTA = 'Bairros atendidos';

interface PropriedadesZonasDaLoja {
  readonly zonas: readonly ZonaEntrega[];
  readonly acoes: AcoesRecurso<ListaZonasEntrega>;
}

/**
 * O cadastro de um bairro novo e a lista dos atendidos, na ordem em que a API devolveu.
 * Excluir é uma ação de cada vez (`ocupado`); criar e editar passam pelo formulário. Tudo é
 * anunciado no mesmo lugar, sob o título da lista.
 */
function ZonasDaLoja({ zonas, acoes: { atualizar, recarregar } }: PropriedadesZonasDaLoja) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const idNovo = useId();
  // Cada criação troca o formulário por um novo, vazio e com o foco, pronto para o próximo bairro.
  const [criadas, setCriadas] = useState(0);
  const { ocupado, aviso, executar, anunciar } = useAcaoPorVez();

  function guardar(zona: ZonaEntrega, anuncio: string) {
    atualizar((lista) => comZonaSalva(lista, zona));
    // A lista volta na ordem da API (cidade e bairro), que o front não recalcula.
    recarregar();
    anunciar(anuncio);
  }

  async function excluir(zona: ZonaEntrega) {
    const excluida = await executar(
      (token) => excluirZonaEntrega(token, zona.id),
      () => {
        atualizar((lista) => semZona(lista, zona.id));
        return `${nomeDaZona(zona)} não recebe mais entrega.`;
      },
    );
    if (excluida) {
      // O título está na tela sempre que a lista está: a ref nunca é nula aqui.
      titulo.current!.focus();
    }
    return excluida;
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
      <section
        aria-labelledby={idNovo}
        className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8 lg:sticky lg:top-22 lg:order-last"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id={idNovo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
            Novo bairro
          </h2>
          <p className="max-w-prose text-base leading-relaxed text-texto-suave">
            Digite o CEP de qualquer rua do bairro: a cidade e o bairro vêm preenchidos, sem erro de digitação.
          </p>
        </div>
        <FormularioZona
          key={criadas}
          nome="Novo bairro"
          rotuloBotao="Adicionar bairro"
          focarAoAbrir={criadas > 0}
          salvar={criarZonaEntrega}
          aoConcluir={(nova) => {
            guardar(nova, `${nomeDaZona(nova)} agora recebe entrega.`);
            setCriadas((quantidade) => quantidade + 1);
          }}
        />
      </section>

      <SecaoCardapio
        titulo={TITULO_LISTA}
        descricao="Bairro fora desta lista não recebe entrega: o cliente de lá só pode retirar na loja."
        aviso={aviso}
        refTitulo={titulo}
      >
        {zonas.length === 0 ? (
          <ListaVazia
            titulo="Nenhum bairro cadastrado"
            texto="Sem bairros, a loja não faz entregas. Cadastre o primeiro com a taxa dele."
          />
        ) : (
          <ul aria-label={TITULO_LISTA} className="flex flex-col gap-2">
            {zonas.map((zona) => (
              <LinhaZona
                key={zona.id}
                zona={zona}
                ocupado={ocupado}
                aoSalvar={(salva) => guardar(salva, `${nomeDaZona(salva)} foi salvo.`)}
                aoExcluir={excluir}
              />
            ))}
          </ul>
        )}
      </SecaoCardapio>
    </div>
  );
}

/** O que a tela mostra: as zonas do modo bairro e a configuração do modo e das faixas (RF11). */
interface DadosEntrega {
  readonly zonas: ListaZonasEntrega;
  readonly configuracao: ConfiguracaoEntrega;
}

async function buscarDadosEntrega(tokenAcesso: string): Promise<DadosEntrega> {
  const [zonas, configuracao] = await Promise.all([listarZonasEntrega(tokenAcesso), obterConfiguracaoEntrega(tokenAcesso)]);
  return { zonas, configuracao };
}

function ConteudoEntrega({ dados, acoes }: { readonly dados: DadosEntrega; readonly acoes: AcoesRecurso<DadosEntrega> }) {
  const { zonas, configuracao } = dados;
  // O raio ainda não pôde ser ligado: as faixas aparecem, mesmo no modo bairro, para o lojista completar o que falta.
  const [preparandoRaio, setPreparandoRaio] = useState(false);
  const acoesZonas: AcoesRecurso<ListaZonasEntrega> = {
    atualizar: (transformar) => acoes.atualizar((atual) => ({ ...atual, zonas: transformar(atual.zonas) })),
    recarregar: acoes.recarregar,
  };
  const guardarConfiguracao = (nova: ConfiguracaoEntrega) => acoes.atualizar((atual) => ({ ...atual, configuracao: nova }));
  return (
    <AreaAlteravel>
      <div className="flex flex-col gap-6">
        <SecaoModoEntrega
          modo={configuracao.modoEntrega}
          temFaixas={configuracao.faixas.length > 0}
          aoTrocar={(nova) => {
            guardarConfiguracao(nova);
            setPreparandoRaio(false);
          }}
          aoFaltar={() => setPreparandoRaio(true)}
        />
        {configuracao.modoEntrega === 'bairro' && !preparandoRaio ? (
          <ZonasDaLoja zonas={zonas.zonas} acoes={acoesZonas} />
        ) : (
          <SecaoFaixasEntrega configuracao={configuracao} aoSalvar={guardarConfiguracao} />
        )}
      </div>
    </AreaAlteravel>
  );
}

/** Entrega da loja (RF11): o modo (bairro ou raio) e a configuração dele. */
export function TelaEntrega() {
  return (
    <TelaDoPainel
      titulo="Entrega"
      descricao="Escolha se a taxa de entrega é por bairro ou por distância (raio) e cadastre os valores."
      buscar={buscarDadosEntrega}
      textoCarregando="Carregando a entrega…"
      tituloFalha="Não foi possível abrir a entrega"
    >
      {(dados, acoes) => <ConteudoEntrega dados={dados} acoes={acoes} />}
    </TelaDoPainel>
  );
}
