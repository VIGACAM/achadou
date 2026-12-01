import achadouArt from "@/assets/explore-achadou.webp.asset.json";
import hotmartArt from "@/assets/explore-hotmart.webp.asset.json";
import mercadoLivreArt from "@/assets/explore-mercadolivre.webp.asset.json";
import shopeeArt from "@/assets/explore-shopee.webp.asset.json";
import tiktokShopArt from "@/assets/explore-tiktokshop.webp.asset.json";

/** "available" destinations can be opened; "coming_soon" ones are shown locked. */
export type DestinationStatus = "available" | "coming_soon";
/** "external" opens another site; "internal" navigates inside Achadou. */
export type DestinationTarget = "external" | "internal";

/** One universe on the Explore ring, as the components draw it. */
export interface Destination {
  id: string;
  name: string;
  /** Short qualifier shown beside the name, for example "Cursos". */
  category?: string;
  description: string;
  logoUrl?: string;
  /** Card artwork. Every card is drawn at the same 4:5 size whatever the file's proportions. */
  imageUrl?: string;
  ctaLabel: string;
  /** Where the destination leads. null until the owner registers a link. */
  url: string | null;
  target: DestinationTarget;
  /** Light the card casts on the stage while it faces the visitor. */
  glow: string;
  /** Placeholder colours used while the artwork loads or if it fails. */
  colors: string[];
  order: number;
  /** Inactive destinations are not shown at all. */
  active: boolean;
  status: DestinationStatus;
}

export interface DestinationLink {
  href: string;
  external: boolean;
}

const CARBON_MESH = ["#0b0b0b", "#141414", "#0b0b0b", "#1b1b1b", "#101010", "#0b0b0b"];
const SOLAR = "#FF641F";
const ELECTRIC = "#00E5FF";

const SEED: Destination[] = [
  {
    id: "shopee",
    name: "Shopee",
    description: "Produtos, utilidades e descobertas.",
    imageUrl: shopeeArt.url,
    ctaLabel: "Explorar Shopee",
    url: null,
    target: "external",
    glow: SOLAR,
    colors: CARBON_MESH,
    order: 1,
    active: true,
    status: "available",
  },
  {
    id: "hotmart",
    name: "Hotmart",
    category: "Cursos",
    description: "Conhecimento, habilidades e renda extra.",
    imageUrl: hotmartArt.url,
    ctaLabel: "Explorar cursos",
    url: null,
    target: "external",
    glow: SOLAR,
    colors: CARBON_MESH,
    order: 2,
    active: true,
    status: "available",
  },
  {
    id: "mercado-livre",
    name: "Mercado Livre",
    description: "Produtos de diferentes categorias.",
    imageUrl: mercadoLivreArt.url,
    ctaLabel: "Explorar Mercado Livre",
    url: null,
    target: "external",
    glow: SOLAR,
    colors: CARBON_MESH,
    order: 3,
    active: true,
    status: "coming_soon",
  },
  {
    id: "tiktok-shop",
    name: "TikTok Shop",
    description: "Tendências, novidades e achados virais.",
    imageUrl: tiktokShopArt.url,
    ctaLabel: "Explorar TikTok Shop",
    url: null,
    target: "external",
    glow: SOLAR,
    colors: CARBON_MESH,
    order: 4,
    active: true,
    status: "coming_soon",
  },
  {
    id: "achadou",
    name: "Achadou",
    description: "Encontre os melhores produtos em um só lugar.",
    imageUrl: achadouArt.url,
    ctaLabel: "Abrir a vitrine",
    url: "/explorar",
    target: "internal",
    glow: ELECTRIC,
    colors: CARBON_MESH,
    order: 5,
    active: true,
    status: "available",
  },
];

/** A stored destination, as the admin panel saves it. */
export interface DestinationRecord {
  slug: string;
  name: string;
  category: string | null;
  description: string;
  image_url: string | null;
  glow: string;
  cta_label: string;
  url: string | null;
  target: string;
  sort_order: number;
  status: string;
  active: boolean;
}

/** Turns a stored record into the destination the ring draws. Unknown values fall back to the locked, external state. */
export function toDestination(record: DestinationRecord): Destination {
  return {
    id: record.slug,
    name: record.name,
    ...(record.category ? { category: record.category } : {}),
    description: record.description,
    ...(record.image_url ? { imageUrl: record.image_url } : {}),
    ctaLabel: record.cta_label,
    url: record.url,
    target: record.target === "internal" ? "internal" : "external",
    glow: record.glow,
    colors: CARBON_MESH,
    order: record.sort_order,
    active: record.active,
    status: record.status === "available" ? "available" : "coming_soon",
  };
}

/** The destinations to show, in display order. The single source every Explore component reads from. */
export function getDestinations(source: Destination[] = SEED): Destination[] {
  return source.filter((item) => item.active).sort((a, b) => a.order - b.order);
}

/**
 * The link a visitor may follow for a destination, or null when it must not redirect:
 * locked or inactive destinations, missing links and anything that is not a full https
 * address (external) or a path inside the site (internal). The address is returned untouched,
 * so affiliate parameters survive.
 */
export function resolveDestinationLink(destination: Destination): DestinationLink | null {
  if (!destination.active || destination.status !== "available") return null;
  const raw = destination.url?.trim();
  if (!raw) return null;
  if (destination.target === "internal") {
    return raw.startsWith("/") && !raw.startsWith("//") ? { href: raw, external: false } : null;
  }
  try {
    return new URL(raw).protocol === "https:" ? { href: raw, external: true } : null;
  } catch {
    return null;
  }
}
