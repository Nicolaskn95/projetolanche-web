const CHAVE = 'projetolanche:painel:som';

/** O que o aparelho lembra do alerta sonoro: se já foi ativado e se o lojista o deixou ligado (R4-3). */
export interface PreferenciaSom {
  readonly ativado: boolean;
  readonly ligado: boolean;
}

const PADRAO: PreferenciaSom = { ativado: false, ligado: true };

function emFormaDePreferencia(valor: unknown): valor is PreferenciaSom {
  const candidato = valor as Partial<Record<keyof PreferenciaSom, unknown>>;
  return typeof candidato.ativado === 'boolean' && typeof candidato.ligado === 'boolean';
}

/** Lê a escolha lembrada; sem armazenamento, sem registro ou com registro estranho, vale o padrão (primeira vez). */
export function lerPreferenciaSom(): PreferenciaSom {
  try {
    const registro = localStorage.getItem(CHAVE);
    if (registro === null) {
      return PADRAO;
    }
    const valor: unknown = JSON.parse(registro);
    return emFormaDePreferencia(valor) ? { ativado: valor.ativado, ligado: valor.ligado } : PADRAO;
  } catch {
    return PADRAO;
  }
}

/** Guarda a escolha no aparelho (nenhum dado pessoal); sem armazenamento, vale só até recarregar. */
export function guardarPreferenciaSom({ ativado, ligado }: PreferenciaSom): void {
  const registro = JSON.stringify({ ativado, ligado });
  try {
    localStorage.setItem(CHAVE, registro);
  } catch {
    // O som segue funcionando, só não fica lembrado.
  }
}
