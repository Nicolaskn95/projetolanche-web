'use client';

import { type ReactNode, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { BotaoLinha } from '@/componentes/painel/cardapio/botao-linha';
import { TelaListaPaginada } from '@/componentes/painel/lista-paginada';
import { type ListaLojasAdmin, type LojaAdmin, ROTULOS_SITUACAO_ASSINATURA, ROTULOS_SITUACAO_LOJA } from '@/contratos';
import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { temCodigo } from '@/servicos/api/erro-api';
import { alterarBloqueioLoja, listarLojasAdmin } from '@/servicos/lojas-admin.servico';
import { dataNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarCentavos } from '@/utilitarios/dinheiro';

import { DialogoBloqueioLoja } from './dialogo-bloqueio-loja';
import { DialogoCriarConta } from './dialogo-criar-conta';

const TITULO_LISTA = 'Lojas da plataforma';
const SEM_VALOR = '—';

function Dado({ rotulo, children }: { readonly rotulo: string; readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-sm text-texto-suave">{rotulo}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}

function DadosDaAssinatura({ assinatura }: { readonly assinatura: LojaAdmin['assinatura'] }) {
  const { plano, fimTeste, proximaCobrancaEm } = assinatura;
  return (
    <>
      <Dado rotulo="Assinatura">{ROTULOS_SITUACAO_ASSINATURA[assinatura.situacao]}</Dado>
      <Dado rotulo="Plano">
        {plano === null ? 'Sem plano' : `${plano.nome}, ${formatarCentavos(plano.valorMensal)} por mês`}
      </Dado>
      <Dado rotulo="Fim do teste">{dataNaLoja(fimTeste)}</Dado>
      <Dado rotulo="Próxima cobrança">{proximaCobrancaEm === null ? SEM_VALOR : dataNaLoja(proximaCobrancaEm)}</Dado>
    </>
  );
}

interface PropriedadesCartaoLoja {
  readonly loja: LojaAdmin;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  /** Envia o bloqueio ou desbloqueio; resolve quando termina, com sucesso ou erro. */
  readonly aoAlterarBloqueio: (loja: LojaAdmin) => Promise<unknown>;
}

function CartaoLoja({ loja, ocupado, aoAlterarBloqueio }: PropriedadesCartaoLoja) {
  const [confirmando, setConfirmando] = useState(false);
  const bloqueada = loja.bloqueadaPeloSuperAdmin;
  const acao = bloqueada ? 'Desbloquear' : 'Bloquear';
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-borda bg-superficie p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-col">
          <h2 className="font-titulo text-lg font-bold break-words">{loja.nome}</h2>
          <a
            href={`/${loja.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit break-all text-texto-suave underline underline-offset-4 hover:text-texto focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto"
          >
            /{loja.slug}
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>
        <p className="rounded-full border border-texto px-3 py-1 text-sm font-bold">
          <span className="sr-only">Situação da loja: </span>
          {ROTULOS_SITUACAO_LOJA[loja.situacao]}
        </p>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <Dado rotulo="Lojista">
          {loja.lojista.nome}
          <span className="block font-normal break-all text-texto-suave">{loja.lojista.email}</span>
        </Dado>
        <Dado rotulo="Criada em">{dataNaLoja(loja.criadoEm)}</Dado>
        <DadosDaAssinatura assinatura={loja.assinatura} />
      </dl>
      <BotaoLinha
        travado={ocupado}
        aria-label={`${acao} ${loja.nome}`}
        className="self-start"
        onClick={() => setConfirmando(true)}
      >
        {acao}
      </BotaoLinha>
      {confirmando && (
        <DialogoBloqueioLoja
          nomeLoja={loja.nome}
          bloquear={!bloqueada}
          ocupado={ocupado}
          aoConfirmar={() => void aoAlterarBloqueio(loja).then(() => setConfirmando(false))}
          aoFechar={() => setConfirmando(false)}
        />
      )}
    </div>
  );
}

const TEXTOS_TELA = {
  titulo: 'Lojas',
  descricao: 'As contas de lojistas da plataforma, da mais recente para a mais antiga, com a situação da assinatura.',
  textoCarregando: 'Carregando as lojas…',
  tituloFalha: 'Não foi possível abrir as lojas',
} as const;

/** As lojas que estão na tela (as páginas já carregadas). */
type LojasNaTela = Pick<ListaLojasAdmin, 'proximoCursor'> & {
  readonly lojas: readonly LojaAdmin[];
};

function comLojaNoTopo(lista: LojasNaTela, nova: LojaAdmin): LojasNaTela {
  return { ...lista, lojas: [nova, ...lista.lojas] };
}

function comLojaTrocada(lista: LojasNaTela, nova: LojaAdmin): LojasNaTela {
  return {
    ...lista,
    lojas: lista.lojas.map((loja) => (loja.id === nova.id ? nova : loja)),
  };
}

/** O que a tela diz depois de bloquear ou desbloquear, pela loja que o servidor devolveu. */
function anuncioDoBloqueio({ nome, situacao, bloqueadaPeloSuperAdmin }: LojaAdmin): string {
  if (bloqueadaPeloSuperAdmin) {
    return `${nome} foi bloqueada.`;
  }
  return situacao === 'bloqueada' ? 'A loja continua bloqueada por falta de pagamento.' : `${nome} foi desbloqueada.`;
}

/** O botão "Criar conta" e o formulário que ele abre. */
function CriarConta({ aoCriar }: { readonly aoCriar: (loja: LojaAdmin) => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Botao className="self-start" onClick={() => setAberto(true)}>
        Criar conta
      </Botao>
      {aberto && (
        <DialogoCriarConta
          aoCriar={(nova) => {
            setAberto(false);
            aoCriar(nova);
          }}
          aoFechar={() => setAberto(false)}
        />
      )}
    </>
  );
}

/** Lojas da plataforma (RF14, RF15): dados da conta, situação da loja e da assinatura, e bloqueio pelo Super Admin. */
export function TelaLojas() {
  const { ocupado, aviso, executar, anunciar } = useAcaoPorVez();

  function alterarBloqueio(loja: LojaAdmin, acoes: AcoesRecurso<LojasNaTela>) {
    return executar(
      (token) =>
        alterarBloqueioLoja(token, loja.id, {
          bloqueada: !loja.bloqueadaPeloSuperAdmin,
        }),
      (nova) => {
        acoes.atualizar((lista) => comLojaTrocada(lista, nova));
        return anuncioDoBloqueio(nova);
      },
      (erro) => {
        // A loja saiu da plataforma: relê a lista; a mensagem da API continua na tela.
        if (temCodigo(erro, 'LOJA_NAO_ENCONTRADA')) {
          acoes.recarregar();
        }
        return false;
      },
    );
  }

  return (
    <TelaListaPaginada
      {...TEXTOS_TELA}
      rotulo={TITULO_LISTA}
      vazio={{
        titulo: 'Nenhuma loja cadastrada.',
        texto: 'As lojas aparecem aqui quando o lojista se cadastra.',
      }}
      espacamento="gap-3"
      campo="lojas"
      buscar={listarLojasAdmin}
      acima={(acoes) => (
        <>
          <CriarConta
            aoCriar={(nova) => {
              acoes.atualizar((lista) => comLojaNoTopo(lista, nova));
              anunciar(`Conta criada. O link para definir a senha foi enviado para ${nova.lojista.email}.`);
            }}
          />
          <AvisoErro mensagem={aviso.erro} />
          <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
            {aviso.anuncio}
          </p>
        </>
      )}
      renderizar={(loja, acoes) => (
        <CartaoLoja loja={loja} ocupado={ocupado} aoAlterarBloqueio={(alvo) => alterarBloqueio(alvo, acoes)} />
      )}
    />
  );
}
