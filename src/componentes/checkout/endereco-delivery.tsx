'use client';

import type { ReactNode } from 'react';

import { enderecoNaArea, type BuscaEndereco } from '@/checkout/entrega';
import type { Entrega } from '@/checkout/use-entrega';
import { CampoSelecao } from '@/componentes/base/campo-selecao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { Girador } from '@/componentes/base/girador';
import { FOCO_LOJA } from '@/componentes/cardapio/estilos-loja';
import type { EnderecoEntrega } from '@/contratos';
import type { ErrosFormulario } from '@/utilitarios/erros-formulario';
import { formatarCep } from '@/utilitarios/formatar-contato';
import { textoDaTaxa } from '@/utilitarios/taxa-entrega';

interface PropriedadesEnderecoDelivery {
  readonly entrega: Entrega;
  readonly enderecos: readonly EnderecoEntrega[];
  readonly erros: ErrosFormulario;
  readonly aoRetirar: () => void;
}

/**
 * O endereço do Delivery (RF16): um endereço lembrado nesta loja ou outro, pelo CEP. O servidor diz
 * se a loja entrega no bairro e com que taxa; o cliente completa número, complemento e ponto de
 * referência.
 */
export function EnderecoDelivery({ entrega, enderecos, erros, aoRetirar }: PropriedadesEnderecoDelivery) {
  const { estado } = entrega;
  return (
    <div className="flex flex-col gap-4">
      {enderecos.length > 0 && (
        <EnderecosLembrados enderecos={enderecos} origem={estado.origem} aoEscolher={entrega.escolherOrigem} />
      )}
      {estado.origem !== null && (
        <>
          <CampoTexto
            rotulo="CEP"
            nome="cep"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            maxLength={9}
            value={formatarCep(estado.cep)}
            onChange={(evento) => entrega.digitarCep(evento.target.value)}
          />
          <SituacaoDaBusca busca={estado.busca} aoTentarDeNovo={entrega.tentarDeNovo} aoRetirar={aoRetirar} />
          <CamposDoEndereco entrega={entrega} erros={erros} />
        </>
      )}
    </div>
  );
}

/** "Rua da Mooca, 250, fundos": a rua, o número e, se houver, o complemento. */
export function linhaDoEndereco(endereco: Pick<EnderecoEntrega, 'logradouro' | 'numero' | 'complemento'>): string {
  return [endereco.logradouro, endereco.numero, endereco.complemento].filter((parte) => parte !== null).join(', ');
}

interface PropriedadesEnderecosLembrados {
  readonly enderecos: readonly EnderecoEntrega[];
  readonly origem: number | 'outro' | null;
  readonly aoEscolher: (origem: number | 'outro') => void;
}

const ESTILO_LINHA_ESCOLHA =
  'flex min-h-14 cursor-pointer items-center gap-4 px-4 py-3 transition-colors hover:bg-fundo has-checked:bg-principal/10';

const ESTILO_RADIO = `size-5 shrink-0 accent-principal ${FOCO_LOJA}`;

/** Endereços usados antes nesta loja, guardados no aparelho (E2-1 revista), e a opção de outro. */
function EnderecosLembrados({ enderecos, origem, aoEscolher }: PropriedadesEnderecosLembrados) {
  return (
    <fieldset className="overflow-hidden rounded-2xl border border-borda bg-superficie">
      <legend className="sr-only">Endereço de entrega</legend>
      <p aria-hidden="true" className="px-4 pt-3 pb-1 text-sm font-semibold">
        Endereços usados nesta loja
      </p>
      <div className="flex flex-col divide-y divide-borda">
        {enderecos.map((endereco, indice) => (
          <label key={`${endereco.cep}-${endereco.numero}-${indice}`} className={ESTILO_LINHA_ESCOLHA}>
            <input type="radio" name="origemEndereco" checked={origem === indice} onChange={() => aoEscolher(indice)} className={ESTILO_RADIO} />
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold break-words">{linhaDoEndereco(endereco)}</span>{' '}
              <span className="text-sm text-texto-suave">
                {endereco.bairro}, {endereco.cidade}
              </span>
            </span>
          </label>
        ))}
        <label className={ESTILO_LINHA_ESCOLHA}>
          <input type="radio" name="origemEndereco" checked={origem === 'outro'} onChange={() => aoEscolher('outro')} className={ESTILO_RADIO} />
          <span className="font-semibold">Outro endereço</span>
        </label>
      </div>
    </fieldset>
  );
}

interface PropriedadesSituacao {
  readonly busca: BuscaEndereco;
  readonly aoTentarDeNovo: () => void;
  readonly aoRetirar: () => void;
}

const ESTILO_QUADRO = 'flex flex-col gap-3 rounded-2xl border px-4 py-3 text-sm leading-relaxed';

/** O que o servidor disse do CEP, em palavras, com a ação que cabe em cada caso. */
function SituacaoDaBusca({ busca, aoTentarDeNovo, aoRetirar }: PropriedadesSituacao) {
  switch (busca.etapa) {
    case 'buscando':
      return (
        <p role="status" className="flex items-center gap-2 text-sm text-texto-suave">
          <Girador />
          Buscando o endereço do CEP…
        </p>
      );
    case 'falha':
      return (
        <div role="alert" className={`${ESTILO_QUADRO} border-erro/40 bg-erro-fundo text-erro`}>
          <p className="font-medium">{busca.mensagem}</p>
          <button
            type="button"
            onClick={aoTentarDeNovo}
            className={`inline-flex min-h-11 items-center self-start rounded-full border border-current px-5 font-semibold hover:bg-erro/10 ${FOCO_LOJA}`}
          >
            Tentar de novo
          </button>
        </div>
      );
    case 'nao_atendido':
      return (
        <OfertaRetirada papel="status" aoRetirar={aoRetirar}>
          <strong className="font-semibold">A loja não entrega neste endereço.</strong> Você pode retirar o pedido na loja.
        </OfertaRetirada>
      );
    case 'atendido':
      return (
        <div className={`${ESTILO_QUADRO} border-borda bg-superficie`}>
          <p className="flex flex-col">
            <span className="text-base font-semibold">
              {busca.endereco.bairro}, {busca.endereco.cidade} - {busca.endereco.uf}
            </span>{' '}
            <span className="text-texto-suave">Taxa de entrega: {textoDaTaxa(busca.zona.taxa)}</span>
          </p>
        </div>
      );
    case 'escolher_bairro':
      return <p className="text-sm text-texto-suave">Escolha o seu bairro na lista dos bairros que a loja atende.</p>;
    default:
      return null;
  }
}

interface PropriedadesOfertaRetirada {
  /** `alert` quando é a resposta a um envio; `status` quando aparece enquanto o cliente preenche. */
  readonly papel: 'alert' | 'status';
  readonly aoRetirar: () => void;
  readonly children: ReactNode;
}

/** Bairro não atendido bloqueia o Delivery e oferece a Retirada (RF20). */
export function OfertaRetirada({ papel, aoRetirar, children }: PropriedadesOfertaRetirada) {
  return (
    <div role={papel} className={`${ESTILO_QUADRO} border-alerta/40 bg-alerta-fundo text-alerta`}>
      <p>{children}</p>
      <button
        type="button"
        onClick={aoRetirar}
        className={`inline-flex min-h-11 items-center self-start rounded-full border border-current px-5 font-semibold hover:bg-alerta/10 ${FOCO_LOJA}`}
      >
        Retirar na loja
      </button>
    </div>
  );
}

/** O que o cliente completa, quando o servidor já resolveu o bairro ou pediu para escolher. */
function CamposDoEndereco({ entrega, erros }: { readonly entrega: Entrega; readonly erros: ErrosFormulario }) {
  const { busca, campos } = entrega.estado;
  if (!enderecoNaArea(busca)) {
    return null;
  }
  return (
    <div className="flex flex-col gap-4">
      {busca.etapa === 'escolher_bairro' && (
        <CampoSelecao
          rotulo="Bairro"
          nome="bairro"
          value={busca.bairroId === null ? '' : busca.bairroId}
          onChange={(evento) => entrega.escolherBairro(evento.target.value)}
          erro={erros.campos.bairro}
        >
          <option value="">Escolha o bairro</option>
          {busca.bairros.map((bairro) => (
            <option key={bairro.id} value={bairro.id}>
              {`${bairro.bairro}, ${bairro.cidade} (${textoDaTaxa(bairro.taxa, 'entrega grátis')})`}
            </option>
          ))}
        </CampoSelecao>
      )}
      <CampoTexto
        rotulo="Rua"
        nome="logradouro"
        autoComplete="address-line1"
        value={campos.logradouro}
        onChange={(evento) => entrega.mudarCampo('logradouro', evento.target.value)}
        erro={erros.campos.logradouro}
      />
      <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3">
        <CampoTexto
          rotulo="Número"
          nome="numero"
          inputMode="text"
          value={campos.numero}
          onChange={(evento) => entrega.mudarCampo('numero', evento.target.value)}
          erro={erros.campos.numero}
        />
        <CampoTexto
          rotulo="Complemento (opcional)"
          nome="complemento"
          autoComplete="address-line2"
          placeholder="Apto, bloco, casa"
          value={campos.complemento}
          onChange={(evento) => entrega.mudarCampo('complemento', evento.target.value)}
          erro={erros.campos.complemento}
        />
      </div>
      <CampoTexto
        rotulo="Ponto de referência (opcional)"
        nome="pontoReferencia"
        value={campos.pontoReferencia}
        onChange={(evento) => entrega.mudarCampo('pontoReferencia', evento.target.value)}
        erro={erros.campos.pontoReferencia}
      />
    </div>
  );
}
