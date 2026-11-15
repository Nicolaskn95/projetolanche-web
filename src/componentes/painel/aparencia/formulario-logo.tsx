'use client';

import type { LojaPainel } from '@/contratos';
import { useEnvioImagem } from '@/ganchos/use-envio-imagem';
import { enviarLogo, removerLogo } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';

import { CampoImagem } from '../imagem/campo-imagem';
import { CartaoFormulario } from '../loja/cartao-formulario';

interface PropriedadesFormularioLogo {
  readonly loja: LojaPainel;
  readonly aoMudarLoja: (loja: LojaPainel) => void;
}

/**
 * Logo da loja (RF12): o arquivo escolhido é conferido e comprimido no navegador (RNF17) antes
 * de ir para a API; remover volta a loja ao estado sem logo.
 */
export function FormularioLogo({ loja, aoMudarLoja }: PropriedadesFormularioLogo) {
  const { chamarAutenticado } = useSessao();
  const envio = useEnvioImagem({
    enviar: async (comprimido) => aoMudarLoja(await chamarAutenticado((token) => enviarLogo(token, comprimido))),
    remover: async () => {
      await chamarAutenticado(removerLogo);
      aoMudarLoja({ ...loja, logoUrl: null });
    },
    avisos: { enviado: 'Logo enviado.', removido: 'Logo removido.' },
  });

  return (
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
      />
    </CartaoFormulario>
  );
}
