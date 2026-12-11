'use client';

import { useEffect, useId, useState } from 'react';

import { type ConexaoProvedorPix, type ConfiguracaoPixPlataforma, type ProvedorPix, ROTULOS_PROVEDOR_PIX } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { apagarAvisoConexao, lerAvisoConexao } from '@/pagamentos/aviso-conexao';
import { avisosDaPlataforma } from '@/pagamentos/aviso-plataforma';
import { obterPixPlataforma } from '@/servicos/configuracao-pix.servico';
import { desconectarProvedorPix, iniciarConexaoProvedorPix, obterProvedorPix } from '@/servicos/pagamentos.servico';
import { recarregarNoCodigo, useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import { dataEHoraNaLoja } from '@/utilitarios/data-hora-loja';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';
import { DialogoDesconexao } from './dialogo-desconexao';

interface TextosSituacao {
  readonly titulo: string;
  readonly texto: (dados: DadosPagamentos) => string;
  /** Sem ação, não há botão de conectar (a loja já está conectada). */
  readonly acao?: string;
  /** Há conexão para desfazer (E3-6 (b)): mostra "Desconectar". */
  readonly podeDesconectar?: boolean;
  /** Classes do cartão, do título e da bolinha de situação. */
  readonly estilo: { readonly cartao: string; readonly titulo: string; readonly bolinha: string };
}

const ESTILO_NORMAL = { cartao: 'border-borda bg-superficie', titulo: '' };
const ESTILO_ALERTA = { cartao: 'border-alerta/50 bg-alerta-fundo', titulo: 'text-alerta' };

const TEXTOS: Record<ConexaoProvedorPix['situacao'], TextosSituacao> = {
  desconectado: {
    titulo: 'PIX não conectado',
    texto: ({ plataforma }) =>
      `Conecte sua conta do ${ROTULOS_PROVEDOR_PIX[plataforma.provedor]} para receber PIX; sem conexão, a loja aceita só Dinheiro e Cartão na Entrega.`,
    acao: 'Conectar',
    estilo: { ...ESTILO_NORMAL, bolinha: 'border-2 border-texto-suave' },
  },
  conectado: {
    titulo: 'PIX conectado',
    texto: ({ conexao: { provedor, conectadoEm }, plataforma }) =>
      // `provedor` e `conectadoEm` só são nulos em `desconectado` (contrato).
      `${ROTULOS_PROVEDOR_PIX[provedor!]}, conectado em ${dataEHoraNaLoja(conectadoEm!)}.${plataforma.ativo ? ' O PIX aparece no checkout da sua loja.' : ''}`,
    podeDesconectar: true,
    estilo: { ...ESTILO_NORMAL, bolinha: 'bg-texto' },
  },
  reconectar: {
    titulo: 'PIX precisa ser reconectado',
    texto: ({ conexao }) =>
      `O ${ROTULOS_PROVEDOR_PIX[conexao.provedor!]} recusou a conexão. Conecte de novo para voltar a receber PIX.`,
    acao: 'Conectar de novo',
    podeDesconectar: true,
    estilo: { ...ESTILO_ALERTA, bolinha: 'bg-alerta' },
  },
};

/** O que a tela mostra: a conexão da loja e a definição de PIX da plataforma (seção 1.1), lidas juntas. */
interface DadosPagamentos {
  readonly conexao: ConexaoProvedorPix;
  readonly plataforma: ConfiguracaoPixPlataforma;
}

async function obterDadosPagamentos(tokenAcesso: string): Promise<DadosPagamentos> {
  const [conexao, plataforma] = await Promise.all([obterProvedorPix(tokenAcesso), obterPixPlataforma(tokenAcesso)]);
  return { conexao, plataforma };
}

/** Aviso de conexão concluída, deixado pela página de retorno: aparece só nesta abertura da tela. */
function useAvisoDeConexao(): ProvedorPix | null {
  // A leitura não muda nada (vale também no Strict Mode); quem apaga é o efeito.
  const [mostrar] = useState(lerAvisoConexao);
  useEffect(apagarAvisoConexao, []);
  return mostrar;
}

/** Cartão da situação da conexão (RF29). "Conectar" leva o lojista à página de autorização do provedor. */
function CartaoConexao({
  conexao,
  plataforma,
  recarregar,
}: DadosPagamentos & {
  /** Relê a conexão e a definição da plataforma (depois de desconectar, ou se o PIX foi desligado). */
  readonly recarregar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const idTitulo = useId();
  const { ocupado, aviso, executar } = useAcaoPorVez(recarregarNoCodigo('PIX_DESATIVADO_PLATAFORMA', recarregar));
  const textos = TEXTOS[conexao.situacao];
  const avisos = avisosDaPlataforma(conexao, plataforma);

  function conectar() {
    void executar(
      (token) => iniciarConexaoProvedorPix(token),
      ({ urlAutorizacao }) => {
        window.location.assign(urlAutorizacao);
        return `Abrindo o ${ROTULOS_PROVEDOR_PIX[plataforma.provedor]}…`;
      },
    );
  }

  function desconectar() {
    // Com sucesso ou erro o diálogo fecha: o erro aparece no cartão, que continua como estava.
    void executar(desconectarProvedorPix, () => {
      recarregar();
      return 'PIX desconectado.';
    }).then(() => setConfirmando(false));
  }

  return (
    <section
      aria-labelledby={idTitulo}
      className={juntarClasses(
        'flex flex-col gap-4 rounded-2xl border p-5 shadow-xs md:p-8',
        textos.estilo.cartao,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <div className="flex flex-col gap-1.5">
          <h2
            id={idTitulo}
            className={juntarClasses(
              'flex items-center gap-3 font-titulo text-2xl font-bold tracking-tight md:text-3xl',
              textos.estilo.titulo,
            )}
          >
            <span
              aria-hidden="true"
              className={juntarClasses('size-3.5 shrink-0 rounded-full', textos.estilo.bolinha)}
            />
            {textos.titulo}
          </h2>
          <p className="max-w-prose text-base leading-relaxed text-texto-suave">{textos.texto({ conexao, plataforma })}</p>
          {avisos.map((aviso) => (
            <p key={aviso} className="max-w-prose text-base leading-relaxed font-semibold text-alerta">
              {aviso}
            </p>
          ))}
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:min-w-52">
          {textos.acao && plataforma.ativo && (
            <Botao onClick={conectar} textoCarregando={ocupado && !confirmando ? 'Conectando…' : undefined}>
              {textos.acao}
            </Botao>
          )}
          {textos.podeDesconectar && (
            <Botao variante="secundario" onClick={() => setConfirmando(true)} disabled={ocupado}>
              Desconectar
            </Botao>
          )}
        </div>
      </div>
      {confirmando && (
        <DialogoDesconexao
          provedor={conexao.provedor!}
          ocupado={ocupado}
          aoConfirmar={desconectar}
          aoFechar={() => setConfirmando(false)}
        />
      )}
      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
        {aviso.anuncio}
      </p>
    </section>
  );
}

/** `/painel/pagamentos`: a conexão da loja com o provedor PIX (RF29). */
export function TelaPagamentos() {
  const conectou = useAvisoDeConexao();
  return (
    <TelaDoPainel
      titulo="Pagamentos"
      descricao="Receba PIX direto na sua conta. Dinheiro e Cartão na Entrega continuam sempre aceitos."
      descricaoCarregada={({ plataforma }) =>
        `Receba PIX direto na sua conta do ${ROTULOS_PROVEDOR_PIX[plataforma.provedor]}. Dinheiro e Cartão na Entrega continuam sempre aceitos.`
      }
      buscar={obterDadosPagamentos}
      textoCarregando="Carregando os pagamentos…"
      tituloFalha="Não foi possível abrir os pagamentos"
    >
      {(dados, { recarregar }) => (
        <>
          {conectou !== null && (
            <p role="status" className="rounded-xl border border-borda bg-superficie px-4 py-3 text-sm font-semibold">
              {ROTULOS_PROVEDOR_PIX[conectou]} conectado.
            </p>
          )}
          <AreaAlteravel>
            <CartaoConexao {...dados} recarregar={recarregar} />
          </AreaAlteravel>
        </>
      )}
    </TelaDoPainel>
  );
}
