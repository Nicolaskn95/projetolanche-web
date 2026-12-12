import {
  rotaCalcularEntregaRaio,
  rotaConsultarCepRaio,
  rotaLocalizarEnderecoEntrega,
  rotaObterEnderecoPorLocalizacao,
  type CalculoEntregaRaio,
  type Coordenadas,
  type ConsultaCepRaio,
  type EnderecoPorLocalizacao,
  type LocalizacaoEntrega,
  type LocalizarEnderecoEntregaEntrada,
} from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Entrega por raio vista pelo cliente final (RF05, RF16, RF20; p4, p5, p6, p9). A loja vem só do slug;
 * o navegador nunca fala com o serviço de mapas, só com estas rotas. As coordenadas vão sempre no
 * corpo (POST), nunca no caminho nem na query string (S6-6).
 */

/** `GET .../entrega/raio/cep/:cep`: preenche o endereço pelo CEP; nunca diz se há entrega. */
export function consultarCepRaio(slug: string, cep: string): Promise<ConsultaCepRaio> {
  return chamarRotaComCorpo(rotaConsultarCepRaio, { parametros: { slug, cep } });
}

/** `POST .../entrega/raio/localizacao`: onde o pino abre para o endereço digitado (`encontrado` ou `aproximado`). */
export function localizarEnderecoEntrega(
  slug: string,
  endereco: LocalizarEnderecoEntregaEntrada['endereco'],
): Promise<LocalizacaoEntrega> {
  return chamarRotaComCorpo(rotaLocalizarEnderecoEntrega, { parametros: { slug }, corpo: { endereco } });
}

/** `POST .../entrega/raio/endereco-por-localizacao`: o endereço das coordenadas do aparelho, só para preencher a tela. */
export function obterEnderecoPorLocalizacao(slug: string, coordenadas: Coordenadas): Promise<EnderecoPorLocalizacao> {
  return chamarRotaComCorpo(rotaObterEnderecoPorLocalizacao, { parametros: { slug }, corpo: { coordenadas } });
}

/** `POST .../entrega/raio/calculo`: a taxa da faixa do ponto confirmado, ou `fora_do_raio`. */
export function calcularEntregaRaio(slug: string, pontoEntrega: Coordenadas): Promise<CalculoEntregaRaio> {
  return chamarRotaComCorpo(rotaCalcularEntregaRaio, { parametros: { slug }, corpo: { pontoEntrega } });
}
