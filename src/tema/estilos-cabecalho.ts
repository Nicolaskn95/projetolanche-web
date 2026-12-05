import type { EstiloCabecalho } from '@/contratos';

/** Rótulo de cada estilo do cabeçalho do cardápio (RF36). */
export const ROTULOS_ESTILO_CABECALHO: Readonly<Record<EstiloCabecalho, string>> = {
  toldo: 'Toldo',
  capa: 'Capa com logo',
  compacto: 'Compacto fixo',
  cartao: 'Cartão flutuante',
  parallax: 'Hero com parallax',
};
