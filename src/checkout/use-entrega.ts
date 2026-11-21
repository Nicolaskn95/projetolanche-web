import { useRef, useState } from 'react';

import { cepSchema, type EnderecoEntrega } from '@/contratos';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';
import { somenteDigitos } from '@/utilitarios/formatar-contato';

import { buscarEndereco } from './buscar-endereco';
import {
  aplicarBusca,
  comEnderecoGuardado,
  estadoInicial,
  paraOutroEndereco,
  type CamposEndereco,
  type EstadoEntrega,
  type TipoEntrega,
} from './entrega';

/** Dígitos do CEP; o resto do que for colado é ignorado. */
const DIGITOS_CEP = 8;

/**
 * A entrega do checkout (RF05, RF16): o tipo, o endereço lembrado ou digitado e a busca do CEP.
 * Só a resposta da última busca vale: uma resposta atrasada de um CEP que o cliente já trocou
 * é descartada.
 */
export function useEntrega(slug: string, enderecos: readonly EnderecoEntrega[]) {
  const [estado, setEstado] = useState(() => estadoInicial(enderecos.length));
  const ultimaBusca = useRef<object | null>(null);

  function buscar(cep: string, guardado: EnderecoEntrega | null) {
    const estaBusca = {};
    ultimaBusca.current = estaBusca;
    const seForAUltima = (mudar: (atual: EstadoEntrega) => EstadoEntrega) => {
      if (ultimaBusca.current === estaBusca) {
        setEstado(mudar);
      }
    };
    buscarEndereco(slug, cep).then(
      (resultado) => seForAUltima((atual) => aplicarBusca(atual, resultado, guardado)),
      (erro: unknown) => seForAUltima((atual) => ({ ...atual, busca: { etapa: 'falha', mensagem: mensagemDoErro(erro) } })),
    );
  }

  function guardadoDa(origem: EstadoEntrega['origem']): EnderecoEntrega | null {
    return typeof origem === 'number' ? enderecos[origem] : null;
  }

  return {
    estado,
    escolherTipo: (tipo: TipoEntrega) => setEstado((atual) => ({ ...atual, tipo })),
    escolherOrigem(origem: number | 'outro') {
      const guardado = guardadoDa(origem);
      if (guardado === null) {
        ultimaBusca.current = null;
        setEstado(paraOutroEndereco);
        return;
      }
      setEstado((atual) => comEnderecoGuardado(atual, guardado, Number(origem)));
      buscar(guardado.cep, guardado);
    },
    digitarCep(texto: string) {
      const cep = somenteDigitos(texto).slice(0, DIGITOS_CEP);
      const completo = cepSchema.safeParse(cep).success;
      ultimaBusca.current = null;
      setEstado((atual) => ({ ...atual, origem: 'outro', cep, busca: { etapa: completo ? 'buscando' : 'sem_cep' } }));
      if (completo) {
        buscar(cep, null);
      }
    },
    mudarCampo: (nome: keyof CamposEndereco, valor: string) =>
      setEstado((atual) => ({ ...atual, campos: { ...atual.campos, [nome]: valor } })),
    escolherBairro: (bairroId: string) =>
      setEstado((atual) =>
        atual.busca.etapa === 'escolher_bairro'
          ? { ...atual, busca: { ...atual.busca, bairroId: bairroId === '' ? null : bairroId } }
          : atual,
      ),
    tentarDeNovo() {
      setEstado((atual) => ({ ...atual, busca: { etapa: 'buscando' } }));
      buscar(estado.cep, guardadoDa(estado.origem));
    },
  };
}

export type Entrega = ReturnType<typeof useEntrega>;
