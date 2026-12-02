/** The showcase state kept in the address, so a search can be shared and survives going back. */
export interface ShowcaseSearch {
  q?: string;
  universo?: string;
  categoria?: string;
  tipo?: string;
  ate?: number;
}

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;

export function parseShowcaseSearch(raw: Record<string, unknown>): ShowcaseSearch {
  return buildShowcaseSearch({
    q: text(raw["q"], 200),
    universo: text(raw["universo"], 80),
    categoria: text(raw["categoria"], 80),
    tipo: text(raw["tipo"], 80),
    ate: typeof raw["ate"] === "number" && raw["ate"] > 0 ? raw["ate"] : undefined,
  });
}

/** Keeps only the filters that are set, so the address stays clean. */
export function buildShowcaseSearch(values: {
  q: string | undefined;
  universo: string | undefined;
  categoria: string | undefined;
  tipo: string | undefined;
  ate: number | undefined;
}): ShowcaseSearch {
  const next: ShowcaseSearch = {};
  if (values.q) next.q = values.q;
  if (values.universo) next.universo = values.universo;
  if (values.categoria) next.categoria = values.categoria;
  if (values.tipo) next.tipo = values.tipo;
  if (values.ate) next.ate = values.ate;
  return next;
}
