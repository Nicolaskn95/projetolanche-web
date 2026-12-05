'use client';

import { LARGURA_MAXIMA_CAPA_PX, type LojaPainel } from '@/contratos';
import { useEnvioImagem } from '@/ganchos/use-envio-imagem';
import { enviarCapa, removerCapa } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';

import { CampoImagem } from '../imagem/campo-imagem';
import { CartaoFormulario } from '../loja/cartao-formulario';

interface PropriedadesFormularioCapa {
  readonly loja: LojaPainel;
  readonly aoMudarLoja: (loja: LojaPainel) => void;
}

/**
 * Foto de capa da loja (RF36): como no logo, o arquivo é conferido e comprimido no navegador
 * (RNF17) antes de ir para a API; remover volta a loja ao estado sem capa.
 */
export function FormularioCapa({ loja, aoMudarLoja }: PropriedadesFormularioCapa) {
  const { chamarAutenticado } = useSessao();
  const envio = useEnvioImagem({
    enviar: async (comprimido) => aoMudarLoja(await chamarAutenticado((token) => enviarCapa(token, comprimido))),
    remover: async () => {
      await chamarAutenticado(removerCapa);
      aoMudarLoja({ ...loja, capaUrl: null });
    },
    larguraMaxima: LARGURA_MAXIMA_CAPA_PX,
    avisos: { enviado: 'Capa enviada.', removido: 'Capa removida.' },
  });

  return (
    <CartaoFormulario
      titulo="Foto de capa"
      descricao="Aparece no topo do cardápio nos estilos com foto (capa, cartão e parallax). Sem foto, esses estilos usam a cor da loja."
      erroGeral={envio.erro}
      enviando={envio.acao === 'enviando'}
      travado={envio.acao !== undefined}
      avisoConcluido={envio.aviso}
      rotuloBotao="Enviar capa"
      textoEnviando="Enviando…"
      aoEnviar={(evento) => {
        evento.preventDefault();
        envio.enviarEscolhida();
      }}
    >
      <CampoImagem
        envio={envio}
        imagemUrl={loja.capaUrl}
        descricaoImagem="Capa atual"
        ajuste="cortada"
        rotuloCampo="Imagem da capa"
        textoSemImagem="Sua loja ainda não tem foto de capa."
        rotuloRemover="Remover capa"
      />
    </CartaoFormulario>
  );
}
