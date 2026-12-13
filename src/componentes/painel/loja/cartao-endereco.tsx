import type { InputHTMLAttributes } from 'react';

import type { LojaPainel } from '@/contratos';
import { CampoCep } from '@/componentes/base/campo-mascarado';
import { CampoNumeroEndereco } from '@/componentes/base/campo-numero-endereco';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { AVISOS_CEP } from '@/ganchos/use-consulta-cep-loja';
import type { EdicaoLoja } from '@/ganchos/use-edicao-loja';
import { notasDoMapa } from '@/utilitarios/ponto-loja';

import { CartaoSecao } from './cartao-secao';
import { SecaoMapaLoja } from './secao-mapa-loja';

/** Id do cartão: alvo do link do aviso "Falta o endereço da loja" (R4-2) e dos links da tela Entrega. */
export const ANCORA_ENDERECO = 'contato-e-endereco';

interface DefinicaoCampo extends InputHTMLAttributes<HTMLInputElement> {
  /** Nome no formulário e caminho dos erros da API (`endereco.cep`). */
  readonly nome: string;
  readonly rotulo: string;
  readonly dica?: string;
  /** Largura na grade de 6 colunas, a partir da tela pequena. */
  readonly className: string;
}

/** Os campos que não têm máscara, em ordem de tela. Telefone, CEP e número têm componente próprio. */
const CAMPOS_DE_TEXTO: readonly DefinicaoCampo[] = [
  {
    nome: 'endereco.logradouro',
    rotulo: 'Rua',
    autoComplete: 'address-line1',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.complemento',
    rotulo: 'Complemento',
    dica: 'Opcional.',
    required: false,
    autoComplete: 'address-line2',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.bairro',
    rotulo: 'Bairro',
    autoComplete: 'address-level3',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.cidade',
    rotulo: 'Cidade',
    autoComplete: 'address-level2',
    className: 'sm:col-span-4',
  },
  {
    nome: 'endereco.uf',
    rotulo: 'UF',
    autoComplete: 'address-level1',
    autoCapitalize: 'characters',
    maxLength: 2,
    className: 'sm:col-span-2',
  },
];

interface PropriedadesCartaoEndereco {
  readonly loja: LojaPainel;
  readonly edicao: EdicaoLoja;
}

/** Endereço da loja (RF23) e o ponto dela no mapa (RF11, p11, p12). */
export function CartaoEndereco({ loja, edicao }: PropriedadesCartaoEndereco) {
  const { rascunho, erros, mudarDados, endereco } = edicao;
  return (
    <CartaoSecao ancora={ANCORA_ENDERECO} titulo="Endereço" descricao="Aparece no cardápio para o cliente saber onde fica a loja.">
      <div className="grid gap-5 sm:grid-cols-6">
        <CampoCep
          rotulo="CEP"
          nome="endereco.cep"
          required
          className="sm:col-span-3"
          valor={rascunho.dados['endereco.cep']}
          aoMudar={(cep) => {
            mudarDados({ 'endereco.cep': cep });
            endereco.consulta.aoMudarCep(cep);
          }}
          erro={erros['endereco.cep']}
        />
        <CampoNumeroEndereco
          rotulo="Número"
          nome="endereco.numero"
          className="sm:col-span-3"
          valor={rascunho.dados['endereco.numero']}
          aoMudar={(numero) => mudarDados({ 'endereco.numero': numero })}
          referencia={endereco.campoNumero}
          erro={erros['endereco.numero']}
        />
        <p aria-live="polite" className="text-sm text-texto-suave sm:col-span-6 empty:hidden">
          {AVISOS_CEP[endereco.consulta.situacao]}
        </p>
        {CAMPOS_DE_TEXTO.map(({ nome, ...campo }) => (
          <CampoTexto
            key={nome}
            nome={nome}
            required
            {...campo}
            value={rascunho.dados[nome]}
            onChange={(evento) => mudarDados({ [nome]: evento.target.value })}
            erro={erros[nome]}
          />
        ))}
        {(loja.endereco !== null || endereco.endereco !== null) && <MapaDoEndereco loja={loja} edicao={edicao} />}
      </div>
    </CartaoSecao>
  );
}

function MapaDoEndereco({ loja, edicao: { endereco, erros, conferirPino } }: PropriedadesCartaoEndereco) {
  const { ponto, mudou } = endereco;
  return (
    <SecaoMapaLoja
      visao={ponto.visao}
      confirmado={ponto.confirmado}
      aoConfirmar={conferirPino}
      aoMoverPino={ponto.moverPino}
      aoLocalizar={ponto.localizar}
      localizando={ponto.localizando}
      podeLocalizar={endereco.endereco !== null}
      erro={erros.pontoLoja}
      notas={notasDoMapa({
        modo: loja.modoEntrega,
        lojaTemEndereco: loja.endereco !== null,
        pontoGravado: loja.pontoLoja,
        pino: ponto.visao.pino,
        mudou,
        confirmado: ponto.confirmado,
      })}
    />
  );
}
