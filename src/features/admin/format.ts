/** Reads a price typed the Brazilian way ("1.299,90") or with a dot. Empty means "no price". */
export function parsePrice(text: string): number | null | "invalid" {
  const raw = text.trim().replace(/^r\$\s*/i, "");
  if (!raw) return null;
  const normalised = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  if (!/^\d+(\.\d{1,2})?$/.test(normalised)) return "invalid";
  return Number(normalised);
}

export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const splitList = (text: string, separator: RegExp) =>
  text
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);

/** Turns a database refusal into words the owner can act on. */
export function explainError(message: string): string {
  if (message.includes("products_published_needs_link"))
    return "Para publicar, informe o link de afiliado.";
  if (message.includes("affiliate_url") || message.includes("original_url") || message.includes("video_url") || message.includes("marketplaces_check") || message.includes("url"))
    return "Confira os links: precisam começar com https://";
  if (message.includes("duplicate") || message.includes("unique"))
    return "Já existe um registro com esse nome ou código.";
  if (message.includes("row-level security") || message.includes("permission"))
    return "Você não tem permissão para isso.";
  return "Não foi possível salvar. Tente de novo.";
}
