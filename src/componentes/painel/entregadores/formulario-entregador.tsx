'use client';

import type { ReactNode } from 'react';

import { type Entregador, type SalvarEntregadorEntrada, salvarEntregadorEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';
import { formatarTelefone } from '@/utilitarios/formatar-contato';
import { entradaDoEntregador } from '@/utilitarios/entregadores';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = ['nome', 'whatsapp'] as const;

interface PropriedadesFormularioEntregador {
  /** Nome do formulário para o leitor de tela (ex: "Novo entregador", "Editar João"). */
  readonly nome: string;
  readonly rotuloBotao: string;
  /** O entregador que o formulário edita; sem ele, os campos começam vazios. */
  readonly entregador?: Entregador;
  /** Chama a rota que grava o entregador, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarEntregadorEntrada) => Promise<Entregador>;
  /** Ao lado do botão de salvar (ex: "Cancelar"). */
  readonly children?: ReactNode;
  /** O primeiro campo recebe o foco ao aparecer (ao abrir a edição, ou depois de cadastrar um). */
  readonly focarAoAbrir: boolean;
  readonly aoConcluir: (entregador: Entregador) => void;
}

/**
 * Nome e WhatsApp de um entregador, para cadastrar ou editar (RF28). Valida pelo contrato antes de enviar e mostra
 * cada erro da API no seu campo. Depois de salvar ele continua travado: quem o usa o tira da tela ou o troca.
 */
export function FormularioEntregador({
  nome,
  rotuloBotao,
  entregador,
  salvar,
  focarAoAbrir,
  aoConcluir,
  children,
}: PropriedadesFormularioEntregador) {
  const { chamarAutenticado } = useSessao();
  const { erros, enviando, aoEnviar } = useEnvioFormulario<SalvarEntregadorEntrada, Entregador>({
    esquema: salvarEntregadorEntradaSchema,
    campos: CAMPOS,
    montarEntrada: entradaDoEntregador,
    enviar: (entrada) =>
      chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  return (
    <form
      noValidate
      aria-label={nome}
      onSubmit={(evento) => void aoEnviar(evento)}
      className="flex flex-col gap-4"
    >
      <AvisoErro mensagem={erros.geral} />
      <CampoTexto
        rotulo="Nome"
        nome="nome"
        required
        maxLength={80}
        autoComplete="off"
        defaultValue={entregador?.nome}
        autoFocus={focarAoAbrir}
        erro={erros.campos.nome}
      />
      <CampoTexto
        rotulo="WhatsApp"
        nome="whatsapp"
        required
        type="tel"
        inputMode="tel"
        autoComplete="off"
        defaultValue={entregador === undefined ? undefined : formatarTelefone(entregador.whatsapp)}
        placeholder="(11) 98765-4321"
        dica="Com DDD. É para este número que vai a mensagem do despacho."
        erro={erros.campos.whatsapp}
      />
      <div className="flex flex-wrap gap-2">
        <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="min-h-12">
          {rotuloBotao}
        </Botao>
        {children}
      </div>
    </form>
  );
}
