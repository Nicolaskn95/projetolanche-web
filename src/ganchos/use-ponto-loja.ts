'use client';

import { useEffect, useRef, useState } from 'react';

import type { Coordenadas, EnderecoLoja, EnderecoLojaEntrada, LocalizacaoEnderecoLoja, LojaPainel } from '@/contratos';
import { localizarEnderecoLoja } from '@/servicos/entregas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { chaveEndereco, visaoDaLocalizacao, visaoInicial, type VisaoMapa } from '@/utilitarios/ponto-loja';

/** Espera depois da última letra do endereço antes de localizar sozinho (cada tecla muda o endereço). */
const ESPERA_LOCALIZAR_MS = 800;

const NAO_ENCONTRADO: LocalizacaoEnderecoLoja = { situacao: 'nao_encontrado' };

/**
 * Consulta onde o endereço fica no mapa: sozinha, um instante depois de o endereço completo mudar (uma vez por
 * endereço, nunca o já salvo ao abrir a tela), e quando o lojista pede. A resposta atrasada de uma consulta
 * antiga é descartada. Falha da consulta é tratada como `nao_encontrado`: o lojista sempre pode arrastar o pino.
 */
function useLocalizacaoEndereco(
  endereco: EnderecoLojaEntrada | null,
  chaveSalva: string | null,
  aoLocalizar: (resultado: LocalizacaoEnderecoLoja) => void,
) {
  const { chamarAutenticado } = useSessao();
  const [localizando, setLocalizando] = useState(false);
  const consultada = useRef(chaveSalva);
  const pedido = useRef<object | null>(null);
  const chave = endereco === null ? null : chaveEndereco(endereco);

  function receber(marca: object, resultado: LocalizacaoEnderecoLoja) {
    if (marca === pedido.current) {
      setLocalizando(false);
      aoLocalizar(resultado);
    }
  }

  function localizar() {
    if (endereco === null) {
      return;
    }
    consultada.current = chaveEndereco(endereco);
    const marca = {};
    pedido.current = marca;
    setLocalizando(true);
    chamarAutenticado((token) => localizarEnderecoLoja(token, endereco)).then(
      (resultado) => receber(marca, resultado),
      () => receber(marca, NAO_ENCONTRADO),
    );
  }
  const localizarRef = useRef(localizar);

  // O temporizador chama sempre a versão mais nova (efeitos rodam na ordem em que aparecem).
  useEffect(() => {
    localizarRef.current = localizar;
  });

  useEffect(() => {
    if (chave === null || chave === consultada.current) {
      return;
    }
    const espera = setTimeout(() => localizarRef.current(), ESPERA_LOCALIZAR_MS);
    return () => clearTimeout(espera);
  }, [chave]);

  /** Volta ao endereço salvo: a consulta em andamento não vale mais, e o endereço salvo não é consultado de novo. */
  function esquecer() {
    consultada.current = chaveSalva;
    pedido.current = null;
    setLocalizando(false);
  }

  return { localizando, localizar, esquecer };
}

/**
 * Ponto da loja no mapa (RF11, p11 e p12): o que o mapa mostra, se o lojista conferiu o pino e a localização
 * do endereço.
 */
export function usePontoLoja(loja: LojaPainel, endereco: EnderecoLojaEntrada | null) {
  const [visao, setVisao] = useState<VisaoMapa>(() => visaoInicial(loja.pontoLoja));
  const chaveSalva = loja.endereco === null ? null : chaveEndereco(loja.endereco);
  // A confirmação vale para o endereço em que foi dada: mudar o endereço pede o pino conferido de novo (p12).
  const [confirmadoPara, setConfirmadoPara] = useState(loja.pontoLoja === null ? null : chaveSalva);
  const chave = endereco === null ? null : chaveEndereco(endereco);
  const confirmado = chave !== null && confirmadoPara === chave;
  const { localizando, localizar, esquecer } = useLocalizacaoEndereco(endereco, chaveSalva, (resultado) => {
    setVisao((atual) => visaoDaLocalizacao(resultado, atual.pino));
    setConfirmadoPara(null);
  });

  function setConfirmado(confirmar: boolean) {
    setConfirmadoPara(confirmar ? chave : null);
  }

  function moverPino(coordenadas: Coordenadas) {
    setVisao((atual) => ({ ...atual, pino: coordenadas, aviso: undefined }));
  }

  /** A loja que a rota devolveu vale daqui em diante: o pino e a confirmação voltam ao que foi gravado. */
  function aoSalvar(salva: LojaPainel) {
    setVisao(visaoInicial(salva.pontoLoja));
    // A loja devolvida acabou de gravar o endereço enviado: nunca vem sem ele.
    setConfirmadoPara(salva.pontoLoja === null ? null : chaveEndereco(salva.endereco as EnderecoLoja));
  }

  /** O lojista descartou as alterações: o pino e a confirmação voltam aos da loja salva. */
  function descartar() {
    esquecer();
    setVisao(visaoInicial(loja.pontoLoja));
    setConfirmadoPara(loja.pontoLoja === null ? null : chaveSalva);
  }

  return { visao, confirmado, setConfirmado, localizando, localizar, moverPino, aoSalvar, descartar };
}
