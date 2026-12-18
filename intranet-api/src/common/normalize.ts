/** Maiúscula, sem acento, espaços normalizados. Usado para comparar nomes e unidades. */
export function norm(texto: unknown): string {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Texto de um item que pode vir como string ou como objeto ({nome}, {sigla}...). */
export function textoDoItem(item: unknown): string {
  if (item == null) return '';
  if (typeof item === 'object') {
    const o = item as Record<string, unknown>;
    return String(o.nome ?? o.name ?? o.nomeServidor ?? o.descricao ?? o.sigla ?? '').trim();
  }
  return String(item).trim();
}

/**
 * Lista de nomes com o texto original (sem normalizar), para exibir.
 * Texto único é separado por vírgula; lista não é separada (um nome pode ter vírgula).
 */
export function toLista(valor: unknown): string[] {
  if (valor == null) return [];
  if (Array.isArray(valor)) return valor.map(textoDoItem).filter(Boolean);
  if (typeof valor === 'object') return [textoDoItem(valor)].filter(Boolean);
  return String(valor).split(',').map((s) => s.trim()).filter(Boolean);
}

/** Nomes normalizados, para comparar. */
export function toNomes(valor: unknown): string[] {
  return toLista(valor).map(norm);
}
