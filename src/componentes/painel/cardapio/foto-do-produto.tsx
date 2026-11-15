'use client';

import { useId } from 'react';

import type { Produto } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { useEnvioImagem } from '@/ganchos/use-envio-imagem';
import { enviarFotoProduto, removerFotoProduto } from '@/servicos/cardapio.servico';
import { useSessao } from '@/sessao/provedor-sessao';

import { CampoImagem } from '../imagem/campo-imagem';

interface PropriedadesFotoDoProduto {
  /** Produto já criado: a rota da foto exige o `:produtoId`. */
  readonly produto: Produto;
  /** Recebe o produto com a foto nova, ou sem foto depois da remoção. */
  readonly aoMudar: (produto: Produto) => void;
}

/**
 * Foto do produto (RF08), na edição: a imagem é conferida e comprimida no navegador (RNF17)
 * antes do envio, como o logo. Fica fora do formulário dos dados: tem rota própria e é
 * gravada na hora, sem esperar o "Salvar produto".
 */
export function FotoDoProduto({ produto, aoMudar }: PropriedadesFotoDoProduto) {
  const { chamarAutenticado } = useSessao();
  const idTitulo = useId();
  const { id, nome, fotoUrl } = produto;
  const envio = useEnvioImagem({
    enviar: async (comprimido) => aoMudar(await chamarAutenticado((token) => enviarFotoProduto(token, id, comprimido))),
    remover: async () => {
      await chamarAutenticado((token) => removerFotoProduto(token, id));
      aoMudar({ ...produto, fotoUrl: null });
    },
    avisos: { enviado: 'Foto enviada.', removido: 'Foto removida.' },
  });

  return (
    <div role="group" aria-labelledby={idTitulo} className="flex flex-col gap-4 border-b border-borda pb-5">
      <div className="flex flex-col gap-1">
        <h4 id={idTitulo} className="font-titulo text-base font-bold">
          Foto do produto
        </h4>
        <p className="max-w-prose text-sm text-texto-suave">
          Aparece junto do produto no cardápio. É gravada assim que você envia ou remove.
        </p>
      </div>
      <AvisoErro mensagem={envio.erro} />
      <CampoImagem
        envio={envio}
        imagemUrl={fotoUrl}
        descricaoImagem={`Foto atual de ${nome}`}
        ajuste="cortada"
        rotuloCampo="Imagem da foto"
        textoSemImagem="Este produto ainda não tem foto."
        rotuloRemover="Remover foto"
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Botao
          variante="secundario"
          onClick={envio.enviarEscolhida}
          disabled={envio.acao !== undefined}
          textoCarregando={envio.acao === 'enviando' ? 'Enviando…' : undefined}
          className="self-start"
        >
          Enviar foto
        </Botao>
        <p role="status" className="text-sm font-semibold text-texto-suave">
          {envio.aviso}
        </p>
      </div>
    </div>
  );
}
