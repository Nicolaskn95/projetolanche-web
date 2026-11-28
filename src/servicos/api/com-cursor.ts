import { chamarRotaComCorpo, type RotaComCorpo } from './cliente-http';

/** A query string só leva o `cursor` quando há uma página seguinte a pedir. */
function comCursor(caminho: string, cursor: string | undefined): `/api/${string}` {
  return (cursor === undefined ? caminho : `${caminho}?${new URLSearchParams({ cursor })}`) as `/api/${string}`;
}

/** Chama uma rota de lista paginada por cursor; sem `cursor`, pede a primeira página. */
export function chamarRotaPaginada<T>(
  rota: RotaComCorpo<T>,
  tokenAcesso: string,
  cursor: string | undefined,
  parametros?: Readonly<Record<string, string>>,
): Promise<T> {
  return chamarRotaComCorpo({ ...rota, caminho: comCursor(rota.caminho, cursor) }, { tokenAcesso, parametros });
}
