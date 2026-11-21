import type { ZonaEntrega } from '@/contratos';

/** Zonas no formato de `zonaEntregaSchema`, na ordem em que a API devolve a lista. */
export const zonaCentro: ZonaEntrega = {
  id: 'a1b2c3d4e5f6a7b8c9d0e1f2',
  cidade: 'São Paulo',
  bairro: 'Centro',
  taxa: 500,
};

export const zonaMooca: ZonaEntrega = {
  id: 'b1b2c3d4e5f6a7b8c9d0e1f2',
  cidade: 'São Paulo',
  bairro: 'Mooca',
  taxa: 0,
};
