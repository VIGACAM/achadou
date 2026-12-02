/** What the showcase understood from the words a visitor typed. */
export interface QueryIntent {
  /** A price ceiling found in the text ("até 50 reais"), or null. */
  priceMax: number | null;
}

const PRICE_CEILING =
  /(?:at[ée]|por menos de|menos de|abaixo de|no m[aá]ximo)\s*(?:r\$\s*)?(\d{1,6}(?:[.,]\d{1,2})?)/i;

export function interpretQuery(text: string): QueryIntent {
  const match = PRICE_CEILING.exec(text);
  const raw = match?.[1];
  if (!raw) return { priceMax: null };
  const value = Number(raw.replace(",", "."));
  return { priceMax: Number.isFinite(value) && value > 0 ? value : null };
}

/**
 * The address a product may send the visitor to: the registered link, untouched, and only
 * when it is a full https address. Anything else never redirects.
 */
export function resolveProductLink(url: string | null | undefined): string | null {
  const raw = url?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).protocol === "https:" ? raw : null;
  } catch {
    return null;
  }
}

export const KIND_LABELS: Record<string, string> = {
  fisico: "Físico",
  digital: "Digital",
  curso: "Curso",
  ebook: "E-book",
  servico: "Serviço",
  outro: "Outro",
};

export function formatPrice(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value);
  } catch {
    return `R$ ${value.toFixed(2).replace(".", ",")}`;
  }
}
