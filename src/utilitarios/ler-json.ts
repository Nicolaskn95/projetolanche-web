/** O texto como JSON, ou `null` quando ele não é JSON. */
export function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}
