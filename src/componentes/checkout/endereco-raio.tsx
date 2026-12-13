'use client';

import { avisoDoMapa, localNoMapa, localPendente, podeConfirmarLocal, type EstadoRaio } from '@/checkout/entrega-raio';
import type { EnderecoLembrado } from '@/checkout/registro-cliente';
import { useLocalizarSozinho, type EntregaRaio } from '@/checkout/use-entrega-raio';
import { CampoCep } from '@/componentes/base/campo-mascarado';
import { CampoNumeroEndereco } from '@/componentes/base/campo-numero-endereco';
import { CampoSelecao } from '@/componentes/base/campo-selecao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { Girador } from '@/componentes/base/girador';
import { ESTILO_ACAO_LOJA, ESTILO_ACAO_SECUNDARIA_LOJA } from '@/componentes/cardapio/estilos-loja';
import { Mapa } from '@/componentes/mapa/mapa';
import { UFS } from '@/contratos';
import type { ErrosFormulario } from '@/utilitarios/erros-formulario';
import { textoDaTaxa } from '@/utilitarios/taxa-entrega';

import { ESTILO_QUADRO, EnderecosLembrados, OfertaRetirada } from './endereco-delivery';

interface PropriedadesEnderecoRaio {
  readonly raio: EntregaRaio;
  readonly enderecos: readonly EnderecoLembrado[];
  readonly erros: ErrosFormulario;
  readonly aoRetirar: () => void;
}

/**
 * O endereço do Delivery no modo raio (RF16; p2, p5, p6): o texto para o entregador, com CEP, a localização do
 * aparelho se o cliente quiser, e a taxa assim que o endereço é achado. O mapa só aparece se ele for impreciso (R6-9).
 */
export function EnderecoRaio({ raio, enderecos, erros, aoRetirar }: PropriedadesEnderecoRaio) {
  const { estado } = raio;
  useLocalizarSozinho(raio);
  return (
    <div className="flex flex-col gap-4">
      {enderecos.length > 0 && <EnderecosLembrados enderecos={enderecos} origem={estado.origem} aoEscolher={raio.escolherOrigem} />}
      {estado.origem !== null && (
        <>
          <UsarLocalizacao raio={raio} />
          <CampoCep rotulo="CEP" nome="cep" valor={estado.cep} aoMudar={raio.digitarCep} erro={erros.campos.cep} />
          <AvisoDoPreenchimento estado={estado} />
          <CamposDoEnderecoRaio raio={raio} erros={erros} />
          <LocalDaEntrega raio={raio} aoRetirar={aoRetirar} />
        </>
      )}
    </div>
  );
}

function UsarLocalizacao({ raio }: { readonly raio: EntregaRaio }) {
  const buscando = raio.estado.trabalho === 'localizacao';
  return (
    <button
      type="button"
      disabled={buscando}
      onClick={raio.usarLocalizacao}
      className={`${ESTILO_ACAO_SECUNDARIA_LOJA} gap-2 self-start disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {buscando && <Girador />}
      {buscando ? 'Buscando sua localização…' : 'Usar minha localização'}
    </button>
  );
}

function AvisoDoPreenchimento({ estado }: { readonly estado: EstadoRaio }) {
  if (estado.trabalho === 'cep') {
    return <Espera texto="Buscando o endereço do CEP…" />;
  }
  return estado.aviso === null ? null : (
    <p role="status" className={`${ESTILO_QUADRO} border-alerta/40 bg-alerta-fundo font-medium text-alerta`}>
      {estado.aviso}
    </p>
  );
}

function CamposDoEnderecoRaio({ raio, erros }: { readonly raio: EntregaRaio; readonly erros: ErrosFormulario }) {
  const { campos, lugar } = raio.estado;
  return (
    <div className="flex flex-col gap-4">
      <CampoTexto
        rotulo="Rua"
        nome="logradouro"
        autoComplete="address-line1"
        value={campos.logradouro}
        onChange={(evento) => raio.mudarCampo('logradouro', evento.target.value)}
        erro={erros.campos.logradouro}
      />
      <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3">
        <CampoNumeroEndereco
          rotulo="Número"
          nome="numero"
          valor={campos.numero}
          aoMudar={(valor) => raio.mudarCampo('numero', valor)}
          erro={erros.campos.numero}
        />
        <CampoTexto
          rotulo="Complemento (opcional)"
          nome="complemento"
          autoComplete="address-line2"
          placeholder="Apto, bloco, casa"
          value={campos.complemento}
          onChange={(evento) => raio.mudarCampo('complemento', evento.target.value)}
          erro={erros.campos.complemento}
        />
      </div>
      <CampoTexto
        rotulo="Bairro"
        nome="bairro"
        value={lugar.bairro}
        onChange={(evento) => raio.mudarLugar('bairro', evento.target.value)}
        erro={erros.campos.bairro}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,6rem)] gap-3">
        <CampoTexto
          rotulo="Cidade"
          nome="cidade"
          autoComplete="address-level2"
          value={lugar.cidade}
          onChange={(evento) => raio.mudarLugar('cidade', evento.target.value)}
          erro={erros.campos.cidade}
        />
        <CampoSelecao
          rotulo="UF"
          nome="uf"
          value={lugar.uf}
          onChange={(evento) => raio.mudarLugar('uf', evento.target.value)}
          erro={erros.campos.uf}
        >
          <option value="">UF</option>
          {UFS.map((uf) => (
            <option key={uf} value={uf}>
              {uf}
            </option>
          ))}
        </CampoSelecao>
      </div>
      <CampoTexto
        rotulo="Ponto de referência (opcional)"
        nome="pontoReferencia"
        value={campos.pontoReferencia}
        onChange={(evento) => raio.mudarCampo('pontoReferencia', evento.target.value)}
        erro={erros.campos.pontoReferencia}
      />
    </div>
  );
}

/** A taxa do endereço e, só quando ele é impreciso, o mapa para o cliente marcar o local (p6, R6-9). */
function LocalDaEntrega({ raio, aoRetirar }: { readonly raio: EntregaRaio; readonly aoRetirar: () => void }) {
  const { estado } = raio;
  const local = localNoMapa(estado);
  return (
    <section aria-label="Local da entrega" className="flex flex-col gap-4">
      {local !== null && (
        <Mapa
          rotulo="Mapa do local da entrega"
          rotuloPino="Pino do local da entrega"
          centro={local.vista.centro}
          zoom={local.vista.zoom}
          pino={{ coordenadas: local.pino.coordenadas, arrastavel: true }}
          aviso={avisoDoMapa(estado)}
          aoMoverPino={raio.moverPino}
          aoTocarMapa={estado.calculo.etapa === 'nenhum' ? raio.moverPino : undefined}
        />
      )}
      <SituacaoDoLocal raio={raio} aoRetirar={aoRetirar} />
    </section>
  );
}

function Espera({ texto }: { readonly texto: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-texto-suave">
      <Girador />
      {texto}
    </p>
  );
}

const CALCULANDO = 'Calculando a taxa de entrega…';

/** Ainda sem taxa: o endereço está sendo digitado, localizado ou espera o cliente marcar o local no mapa. */
function SemTaxa({ raio, aoRetirar }: { readonly raio: EntregaRaio; readonly aoRetirar: () => void }) {
  const { estado } = raio;
  if (localPendente(estado) !== null) {
    return <Espera texto={CALCULANDO} />;
  }
  if (localNoMapa(estado) === null) {
    return <p className="text-sm leading-relaxed text-texto-suave">Preencha o endereço completo, com o número, para ver a taxa de entrega.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {podeConfirmarLocal(estado) && (
        <button type="button" onClick={raio.confirmar} className={`${ESTILO_ACAO_LOJA} self-stretch md:self-start`}>
          Confirmar local
        </button>
      )}
      <OfertaRetirada papel="status" aoRetirar={aoRetirar}>
        Para receber em casa, marque e confirme o local da entrega no mapa. Se preferir, retire o pedido na loja.
      </OfertaRetirada>
    </div>
  );
}

function SituacaoDoLocal({ raio, aoRetirar }: { readonly raio: EntregaRaio; readonly aoRetirar: () => void }) {
  const { calculo } = raio.estado;
  switch (calculo.etapa) {
    case 'calculando':
      return <Espera texto={CALCULANDO} />;
    case 'atendido':
      return (
        <p role="status" className={`${ESTILO_QUADRO} border-borda bg-superficie`}>
          <span className="font-semibold">{localNoMapa(raio.estado) === null ? 'Entregamos neste endereço.' : 'Local confirmado.'}</span>
          <span className="text-texto-suave">Taxa de entrega: {textoDaTaxa(calculo.taxa)}</span>
        </p>
      );
    case 'fora_do_raio':
      return (
        <OfertaRetirada papel="alert" aoRetirar={aoRetirar}>
          <strong className="font-semibold">{calculo.mensagem}</strong> Você pode retirar o pedido na loja.
        </OfertaRetirada>
      );
    case 'falha':
      return (
        <div role="alert" className={`${ESTILO_QUADRO} border-erro/40 bg-erro-fundo text-erro`}>
          <p className="font-medium">{calculo.mensagem}</p>
          <button type="button" onClick={raio.tentarDeNovo} className={`${ESTILO_ACAO_SECUNDARIA_LOJA} self-start`}>
            Tentar de novo
          </button>
        </div>
      );
    default:
      return <SemTaxa raio={raio} aoRetirar={aoRetirar} />;
  }
}
