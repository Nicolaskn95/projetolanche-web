'use client';

import { useEffect, useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { useEnvioImagem } from '@/ganchos/use-envio-imagem';
import { enviarLogo, removerLogo } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { ErroLeituraImagem, lerDimensoes, problemaDaImagem } from '@/utilitarios/comprimir-imagem';
import type { DimensoesImagem } from '@/utilitarios/recorte-imagem';

import { CampoImagem } from '../imagem/campo-imagem';
import { CartaoFormulario } from '../loja/cartao-formulario';
import { DialogoRecorteLogo } from './dialogo-recorte-logo';

interface PropriedadesFormularioLogo {
  readonly loja: LojaPainel;
  readonly aoMudarLoja: (loja: LojaPainel) => void;
}

interface RecortePendente {
  readonly arquivo: File;
  readonly urlPrevia: string;
  readonly dimensoes: DimensoesImagem;
}

/**
 * Logo da loja (RF12): o arquivo escolhido abre o recorte quadrado antes de ser comprimido no
 * navegador (RNF17) e enviado para a API; remover volta a loja ao estado sem logo.
 */
export function FormularioLogo({ loja, aoMudarLoja }: PropriedadesFormularioLogo) {
  const { chamarAutenticado } = useSessao();
  const [recorte, setRecorte] = useState<RecortePendente | null>(null);
  const envio = useEnvioImagem({
    enviar: async (comprimido) => aoMudarLoja(await chamarAutenticado((token) => enviarLogo(token, comprimido))),
    remover: async () => {
      await chamarAutenticado(removerLogo);
      aoMudarLoja({ ...loja, logoUrl: null });
    },
    avisos: { enviado: 'Logo enviado.', removido: 'Logo removido.' },
  });

  useEffect(() => {
    const url = recorte?.urlPrevia;
    return () => {
      if (url !== undefined) {
        URL.revokeObjectURL(url);
      }
    };
  }, [recorte]);

  async function abrirRecorte(arquivo: File) {
    const problema = problemaDaImagem(arquivo);
    if (problema !== undefined) {
      envio.mostrarErro(problema);
      return;
    }
    try {
      const dimensoes = await lerDimensoes(arquivo);
      setRecorte({ arquivo, urlPrevia: URL.createObjectURL(arquivo), dimensoes });
    } catch (falha) {
      envio.mostrarErro(new ErroLeituraImagem(falha).message);
    }
  }

  function confirmarRecorte(recortado: File) {
    setRecorte(null);
    envio.enviarArquivo(recortado);
  }

  function cancelarRecorte() {
    setRecorte(null);
    envio.limparCampo();
  }

  return (
    <>
      <CartaoFormulario
        titulo="Logo"
        descricao="Aparece no topo do cardápio e na prévia do link enviado pelo WhatsApp."
        erroGeral={envio.erro}
        enviando={envio.acao === 'enviando'}
        travado={envio.acao !== undefined}
        avisoConcluido={envio.aviso}
        rotuloBotao="Enviar logo"
        textoEnviando="Enviando…"
        aoEnviar={(evento) => {
          evento.preventDefault();
          envio.enviarEscolhida();
        }}
      >
        <CampoImagem
          envio={envio}
          imagemUrl={loja.logoUrl}
          descricaoImagem="Logo atual"
          ajuste="contida"
          rotuloCampo="Imagem do logo"
          textoSemImagem="Sua loja ainda não tem logo."
          rotuloRemover="Remover logo"
          aoEscolherArquivo={(arquivo) => void abrirRecorte(arquivo)}
        />
      </CartaoFormulario>
      {recorte !== null && (
        <DialogoRecorteLogo
          arquivo={recorte.arquivo}
          urlPrevia={recorte.urlPrevia}
          dimensoes={recorte.dimensoes}
          aoConfirmar={confirmarRecorte}
          aoCancelar={cancelarRecorte}
        />
      )}
    </>
  );
}
