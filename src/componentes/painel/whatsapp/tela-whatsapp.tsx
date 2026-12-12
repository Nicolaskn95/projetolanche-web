'use client';

import { useState } from 'react';

import { QrCodePix } from '@/componentes/acompanhamento/qr-code-pix';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { AVISO_RISCO_WHATSAPP, type CargaWhatsappAtualizado, type ConexaoWhatsapp } from '@/contratos';
import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { iniciarConexaoWhatsapp, obterWhatsapp } from '@/servicos/whatsapp.servico';
import { useTempoRealWhatsapp } from '@/tempo-real/use-tempo-real-whatsapp';
import { dataEHoraNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarNumeroWhatsapp } from '@/utilitarios/formatar-contato';

import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';

const INSTRUCAO_LEITURA = 'Abra o WhatsApp no celular da loja, toque em Aparelhos conectados e leia o código.';

const DICAS_RISCO = [
  {
    titulo: 'Evite chip recém-criado:',
    texto: 'use um número com histórico de conversas reais e perfil comercial preenchido (foto, nome e endereço).',
  },
  {
    titulo: 'Não faça disparos em massa:',
    texto:
      'o PagMenu envia só mensagens de pedidos. Evite usar o mesmo número para promoções a quem não falou com a loja.',
  },
  {
    titulo: 'Use o WhatsApp no celular com frequência:',
    texto: 'depois de cerca de 14 dias sem uso, o WhatsApp desconecta o sistema e os avisos param.',
  },
] as const;

/**
 * Onde está o QR Code: `ausente` (nada pedido), `gerando` (pedido, esperando o evento), `exibido` ou
 * `venceu` (o QR Code que estava na tela venceu sem leitura). O código nunca sai da memória (RNF08).
 */
type QrCode =
  | { readonly fase: 'ausente' | 'gerando' | 'venceu' }
  | { readonly fase: 'exibido'; readonly codigo: string };

const SEM_QR_CODE: QrCode = { fase: 'ausente' };

/** O QR Code depois de uma resposta ou evento: com código, mostra; sem, espera o evento. */
function qrCodeRecebido(codigo: string | null): QrCode {
  return codigo === null ? { fase: 'gerando' } : { fase: 'exibido', codigo };
}

/** O QR Code depois de um evento (seção 3.10): conectado o tira; sem código, o que estava na tela venceu. */
function qrCodeDoEvento({ conexao, codigoQr }: CargaWhatsappAtualizado, atual: QrCode): QrCode {
  if (conexao.situacao === 'conectado') return SEM_QR_CODE;
  if (codigoQr !== null) return qrCodeRecebido(codigoQr);
  return atual.fase === 'exibido' ? { fase: 'venceu' } : atual;
}

function tituloDaSituacao(conexao: ConexaoWhatsapp): string {
  if (conexao.situacao === 'conectado') {
    // `numero` só é nulo se a loja nunca conectou (contrato), o que exclui `conectado`.
    return `WhatsApp conectado: ${formatarNumeroWhatsapp(conexao.numero!)}`;
  }
  return conexao.situacao === 'conectando' ? 'Conectando o WhatsApp' : 'WhatsApp não conectado';
}

const TEXTO_SITUACAO = {
  conectado: (conexao: ConexaoWhatsapp) =>
    `Conectado em ${dataEHoraNaLoja(conexao.conectadoEm!)}. As mensagens aos clientes e aos entregadores saem por este número.`,
  conectando: () => INSTRUCAO_LEITURA,
  desconectado: () =>
    'Sem conexão, os pedidos funcionam normalmente e o cliente acompanha pela página do pedido.',
} as const;

/** O QR Code, ou o que o lugar dele diz (gerando, venceu); nada quando não há o que dizer. */
function AreaQrCode({ qr }: { readonly qr: QrCode }) {
  if (qr.fase === 'exibido') {
    return <QrCodePix codigo={qr.codigo} descricao="QR Code para conectar o WhatsApp da loja" />;
  }
  if (qr.fase === 'gerando') {
    return (
      <p role="status" className="font-semibold text-texto-suave">
        Gerando o QR Code...
      </p>
    );
  }
  return qr.fase === 'venceu' ? (
    <p role="status" className="font-semibold text-alerta">
      O QR Code venceu. Gere outro.
    </p>
  ) : null;
}

/** O risco da conexão e como reduzi-lo, antes do QR Code (RNF04). */
function AvisoRisco() {
  return (
    <div className="flex max-w-prose flex-col gap-3 rounded-xl border border-borda bg-fundo px-4 py-3 text-sm leading-relaxed">
      <h3 className="text-base font-bold">Antes de conectar seu WhatsApp</h3>
      <p>{AVISO_RISCO_WHATSAPP}</p>
      <p>Para reduzir esse risco:</p>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {DICAS_RISCO.map(({ titulo, texto }) => (
          <li key={titulo}>
            <strong>{titulo}</strong> {texto}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface PropriedadesCartao {
  readonly conexao: ConexaoWhatsapp;
  readonly acoes: AcoesRecurso<ConexaoWhatsapp>;
}

/** Cartão da conexão (RF30): situação, aviso de risco (RNF04) e QR Code. A queda é avisada pela faixa global. */
function CartaoWhatsapp({ conexao, acoes }: PropriedadesCartao) {
  const [qr, setQr] = useState<QrCode>(SEM_QR_CODE);
  const { ocupado, aviso, executar } = useAcaoPorVez();
  const [riscoEntendido, setRiscoEntendido] = useState(false);
  const conectado = conexao.situacao === 'conectado';

  useTempoRealWhatsapp(acoes.recarregar, (carga) => {
    acoes.atualizar(() => carga.conexao);
    setQr((atual) => qrCodeDoEvento(carga, atual));
  });

  function gerarQrCode() {
    setQr(SEM_QR_CODE);
    void executar(iniciarConexaoWhatsapp, (inicio) => {
      acoes.atualizar(() => inicio.conexao);
      setQr(inicio.conexao.situacao === 'conectado' ? SEM_QR_CODE : qrCodeRecebido(inicio.codigoQr));
      return 'QR Code pedido.';
    });
  }

  return (
    <section
      aria-label="Conexão do WhatsApp"
      className="flex max-w-2xl flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="font-titulo text-2xl font-bold tracking-tight md:text-3xl">
          {tituloDaSituacao(conexao)}
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">
          {TEXTO_SITUACAO[conexao.situacao](conexao)}
        </p>
      </div>
      {!conectado && (
        <>
          <AvisoRisco />
          <label className="flex min-h-12 max-w-prose cursor-pointer items-center gap-3 text-base font-semibold">
            <input
              type="checkbox"
              checked={riscoEntendido}
              onChange={(evento) => setRiscoEntendido(evento.target.checked)}
              className="size-6 shrink-0 cursor-pointer accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
            />
            Li e entendi que o número pode ser restringido ou bloqueado pelo WhatsApp.
          </label>
          <Botao
            onClick={gerarQrCode}
            disabled={!riscoEntendido}
            textoCarregando={ocupado ? 'Gerando…' : undefined}
            className="self-start"
          >
            {aviso.erro ? 'Tentar de novo' : 'Gerar QR Code'}
          </Botao>
          <AvisoErro mensagem={aviso.erro} />
          <AreaQrCode qr={qr} />
        </>
      )}
    </section>
  );
}

const TEXTOS_TELA = {
  titulo: 'WhatsApp',
  descricao: 'Conecte o número da loja para avisar clientes e entregadores. Os pedidos funcionam com ou sem a conexão.',
  textoCarregando: 'Carregando o WhatsApp…',
  tituloFalha: 'Não foi possível abrir o WhatsApp',
} as const;

/** `/painel/whatsapp`: a conexão do WhatsApp da loja (RF30, RNF04). */
export function TelaWhatsapp() {
  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={obterWhatsapp}>
      {(conexao, acoes) => (
        <AreaAlteravel>
          <CartaoWhatsapp conexao={conexao} acoes={acoes} />
        </AreaAlteravel>
      )}
    </TelaDoPainel>
  );
}
