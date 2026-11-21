'use client';

import { useState } from 'react';

import type { RegistroCliente } from '@/checkout/registro-cliente';
import { ESTILO_ACAO_LOJA } from '@/componentes/cardapio/estilos-loja';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { clientePedidoEntradaSchema, type ClientePedidoEntrada } from '@/contratos';
import { errosDaValidacao, SEM_ERROS } from '@/utilitarios/erros-formulario';
import { formatarTelefone, somenteDigitos } from '@/utilitarios/formatar-contato';

import { ResumoEtapa } from './etapa-checkout';

interface PropriedadesIdentificacao {
  /** Nome e WhatsApp lembrados nesta loja (E2-7), para já virem preenchidos. */
  readonly registro: RegistroCliente;
  /** O cliente identificado, ou `null` quando ele volta para alterar. */
  readonly aoMudar: (cliente: ClientePedidoEntrada | null) => void;
}

/**
 * Identificação simples (RF04): só nome e WhatsApp, validados pelo esquema do contrato. O cliente
 * só avança com os dois válidos.
 */
export function IdentificacaoCliente({ registro, aoMudar }: PropriedadesIdentificacao) {
  const [nome, setNome] = useState(registro.nome);
  const [whatsapp, setWhatsapp] = useState(formatarTelefone(registro.whatsapp));
  const [erros, setErros] = useState(SEM_ERROS);
  const [confirmado, setConfirmado] = useState<ClientePedidoEntrada | null>(null);
  const [alterando, setAlterando] = useState(false);

  function confirmar(cliente: ClientePedidoEntrada | null) {
    setConfirmado(cliente);
    aoMudar(cliente);
  }

  if (confirmado !== null) {
    return (
      <ResumoEtapa
        titulo={confirmado.nome}
        detalhe={formatarTelefone(confirmado.whatsapp)}
        rotuloAlterar="Alterar seus dados"
        aoAlterar={() => {
          setAlterando(true);
          confirmar(null);
        }}
      />
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(evento) => {
        evento.preventDefault();
        const resultado = clientePedidoEntradaSchema.safeParse({ nome, whatsapp: somenteDigitos(whatsapp) });
        if (resultado.success) {
          setErros(SEM_ERROS);
          confirmar(resultado.data);
        } else {
          setErros(errosDaValidacao(resultado.error));
        }
      }}
    >
      <CampoTexto
        rotulo="Nome"
        nome="nome"
        autoComplete="name"
        autoFocus={alterando}
        value={nome}
        onChange={(evento) => setNome(evento.target.value)}
        erro={erros.campos.nome}
      />
      <CampoTexto
        rotulo="WhatsApp"
        nome="whatsapp"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="(11) 98765-4321"
        value={whatsapp}
        onChange={(evento) => setWhatsapp(evento.target.value)}
        erro={erros.campos.whatsapp}
      />
      <button type="submit" className={`${ESTILO_ACAO_LOJA} self-stretch md:self-start`}>
        Continuar
      </button>
    </form>
  );
}
