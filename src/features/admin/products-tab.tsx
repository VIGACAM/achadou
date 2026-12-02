import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { KIND_LABELS, formatPrice, resolveProductLink } from "@/features/search/intent";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { explainError, parsePrice, splitList } from "./format";
import { removeImage } from "./media";
import { ConfirmDelete, Field, ImageField, Thumb, fieldClass, ghostButton, primaryButton } from "./ui";

type Product = Tables<"products">;

const STATUS_LABELS: Record<string, string> = {
  draft: "Rascunho",
  published: "Publicado",
  archived: "Arquivado",
};

interface Draft {
  id: string | null;
  name: string;
  affiliateUrl: string;
  originalUrl: string;
  marketplaceId: string;
  categoryId: string;
  kind: string;
  shortDescription: string;
  description: string;
  price: string;
  previousPrice: string;
  imageUrl: string | null;
  videoUrl: string;
  features: string;
  tags: string;
  featured: boolean;
  status: string;
}

const EMPTY: Draft = {
  id: null,
  name: "",
  affiliateUrl: "",
  originalUrl: "",
  marketplaceId: "",
  categoryId: "",
  kind: "fisico",
  shortDescription: "",
  description: "",
  price: "",
  previousPrice: "",
  imageUrl: null,
  videoUrl: "",
  features: "",
  tags: "",
  featured: false,
  status: "draft",
};

const priceText = (value: number | null) => (value === null ? "" : String(value).replace(".", ","));

function toDraft(product: Product): Draft {
  return {
    id: product.id,
    name: product.name,
    affiliateUrl: product.affiliate_url ?? "",
    originalUrl: product.original_url ?? "",
    marketplaceId: product.marketplace_id ?? "",
    categoryId: product.category_id ?? "",
    kind: product.kind,
    shortDescription: product.short_description,
    description: product.description,
    price: priceText(product.price),
    previousPrice: priceText(product.previous_price),
    imageUrl: product.image_url,
    videoUrl: product.video_url ?? "",
    features: product.features.join("\n"),
    tags: product.tags.join(", "),
    featured: product.featured,
    status: product.status,
  };
}

export function ProductsTab() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("");

  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });
  const options = useQuery({
    queryKey: ["admin", "product-options"],
    queryFn: async () => {
      const [marketplaces, categories] = await Promise.all([
        supabase.from("marketplaces").select("id, name, target").order("sort_order"),
        supabase.from("categories").select("id, name").order("sort_order").order("name"),
      ]);
      return {
        marketplaces: (marketplaces.data ?? []).filter((item) => item.target === "external"),
        categories: categories.data ?? [],
      };
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const save = useMutation({
    mutationFn: async (input: Draft) => {
      const name = input.name.trim();
      if (!name) throw new Error("Informe o nome do produto.");
      const price = parsePrice(input.price);
      const previousPrice = parsePrice(input.previousPrice);
      if (price === "invalid" || previousPrice === "invalid")
        throw new Error("Confira o preço. Exemplo: 49,90");
      const affiliate = input.affiliateUrl.trim();
      if (affiliate && !resolveProductLink(affiliate))
        throw new Error("O link de afiliado precisa começar com https://");
      if (input.status === "published" && !affiliate)
        throw new Error("Para publicar, informe o link de afiliado.");

      const values = {
        name,
        affiliate_url: affiliate || null,
        original_url: input.originalUrl.trim() || null,
        marketplace_id: input.marketplaceId || null,
        category_id: input.categoryId || null,
        kind: input.kind,
        short_description: input.shortDescription.trim(),
        description: input.description.trim(),
        price,
        previous_price: previousPrice,
        image_url: input.imageUrl,
        video_url: input.videoUrl.trim() || null,
        features: splitList(input.features, /\n/),
        tags: splitList(input.tags, /,/),
        featured: input.featured,
        status: input.status,
      };
      const { error } = input.id
        ? await supabase.from("products").update(values).eq("id", input.id)
        : await supabase.from("products").insert({ ...values, code: "", slug: "" });
      if (error) throw new Error(explainError(error.message));
    },
    onSuccess: () => {
      toast.success("Produto salvo.");
      setDraft(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: async (product: Product) => {
      const { error } = await supabase.from("products").delete().eq("id", product.id);
      if (error) throw new Error(explainError(error.message));
      const { count } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("image_url", product.image_url ?? "");
      if (!count) await removeImage(product.image_url);
    },
    onSuccess: () => {
      toast.success("Produto excluído.");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const list = (products.data ?? []).filter((item) => {
    const needle = filter.trim().toLowerCase();
    return !needle || `${item.name} ${item.code}`.toLowerCase().includes(needle);
  });
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));

  return (
    <section aria-labelledby="products-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="products-title" className="font-display text-2xl font-bold tracking-[-0.03em]">
          Produtos
        </h2>
        <button type="button" className={primaryButton} onClick={() => setDraft(EMPTY)}>
          <Plus className="size-4" aria-hidden />
          Novo produto
        </button>
      </div>
      <input
        type="search"
        aria-label="Filtrar produtos"
        placeholder="Filtrar por nome ou código"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        className={`${fieldClass} mt-4`}
      />

      {products.isLoading ? (
        <p className="mt-8 text-sm text-muted-foreground">Carregando…</p>
      ) : products.isError ? (
        <p className="mt-8 text-sm text-muted-foreground">Não foi possível carregar os produtos.</p>
      ) : list.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          {products.data?.length
            ? "Nenhum produto com esse filtro."
            : "Nenhum produto cadastrado ainda. Comece pelo botão “Novo produto”."}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {list.map((product) => (
            <li key={product.id} className="py-4">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <Thumb url={product.image_url} className="size-16" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {product.code} · {KIND_LABELS[product.kind] ?? product.kind}
                    {product.price !== null
                      ? ` · ${formatPrice(product.price, product.currency)}`
                      : ""}
                  </p>
                  <p
                    className={
                      product.status === "published"
                        ? "mt-1 text-xs font-medium text-accent"
                        : "mt-1 text-xs font-medium text-foreground/60"
                    }
                  >
                    {STATUS_LABELS[product.status] ?? product.status}
                    {product.featured ? " · Destaque" : ""}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={ghostButton} onClick={() => setDraft(toDraft(product))}>
                  <Pencil className="size-3.5" aria-hidden />
                  Editar
                </button>
                <button
                  type="button"
                  className={ghostButton}
                  onClick={() =>
                    setDraft({
                      ...toDraft(product),
                      id: null,
                      name: `${product.name} (cópia)`,
                      status: "draft",
                    })
                  }
                >
                  <Copy className="size-3.5" aria-hidden />
                  Duplicar
                </button>
                <ConfirmDelete
                  title={`Excluir “${product.name}”?`}
                  onConfirm={() => remove.mutate(product)}
                >
                  <button type="button" className={ghostButton}>
                    <Trash2 className="size-3.5" aria-hidden />
                    Excluir
                  </button>
                </ConfirmDelete>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={draft !== null} onOpenChange={(open) => (open ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Editar produto" : "Novo produto"}</DialogTitle>
            <DialogDescription>
              Só o nome é obrigatório. Para publicar, é preciso o link de afiliado.
            </DialogDescription>
          </DialogHeader>
          {draft ? (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate(draft);
              }}
            >
              <Field label="Nome">
                {(id) => (
                  <input
                    id={id}
                    required
                    maxLength={160}
                    value={draft.name}
                    onChange={(event) => set("name", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field
                label="Link de afiliado"
                hint="É para onde o visitante vai. Fica salvo exatamente como você colar."
              >
                {(id) => (
                  <input
                    id={id}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={draft.affiliateUrl}
                    onChange={(event) => set("affiliateUrl", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <ImageField
                label="Foto principal"
                mode="product"
                value={draft.imageUrl}
                onChange={(url) => set("imageUrl", url)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Universo">
                  {(id) => (
                    <select
                      id={id}
                      value={draft.marketplaceId}
                      onChange={(event) => set("marketplaceId", event.target.value)}
                      className={fieldClass}
                    >
                      <option value="">Sem universo</option>
                      {options.data?.marketplaces.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Categoria">
                  {(id) => (
                    <select
                      id={id}
                      value={draft.categoryId}
                      onChange={(event) => set("categoryId", event.target.value)}
                      className={fieldClass}
                    >
                      <option value="">Sem categoria</option>
                      {options.data?.categories.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Tipo">
                  {(id) => (
                    <select
                      id={id}
                      value={draft.kind}
                      onChange={(event) => set("kind", event.target.value)}
                      className={fieldClass}
                    >
                      {Object.entries(KIND_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Situação">
                  {(id) => (
                    <select
                      id={id}
                      value={draft.status}
                      onChange={(event) => set("status", event.target.value)}
                      className={fieldClass}
                    >
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Preço atual (opcional)">
                  {(id) => (
                    <input
                      id={id}
                      inputMode="decimal"
                      placeholder="49,90"
                      value={draft.price}
                      onChange={(event) => set("price", event.target.value)}
                      className={fieldClass}
                    />
                  )}
                </Field>
                <Field label="Preço anterior (opcional)">
                  {(id) => (
                    <input
                      id={id}
                      inputMode="decimal"
                      placeholder="79,90"
                      value={draft.previousPrice}
                      onChange={(event) => set("previousPrice", event.target.value)}
                      className={fieldClass}
                    />
                  )}
                </Field>
              </div>
              <Field label="Descrição curta">
                {(id) => (
                  <input
                    id={id}
                    maxLength={200}
                    value={draft.shortDescription}
                    onChange={(event) => set("shortDescription", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field label="Descrição completa">
                {(id) => (
                  <textarea
                    id={id}
                    rows={4}
                    value={draft.description}
                    onChange={(event) => set("description", event.target.value)}
                    className={`${fieldClass} h-auto py-3`}
                  />
                )}
              </Field>
              <Field label="Características" hint="Uma por linha.">
                {(id) => (
                  <textarea
                    id={id}
                    rows={3}
                    value={draft.features}
                    onChange={(event) => set("features", event.target.value)}
                    className={`${fieldClass} h-auto py-3`}
                  />
                )}
              </Field>
              <Field label="Tags" hint="Separadas por vírgula. Ajudam o produto a ser encontrado.">
                {(id) => (
                  <input
                    id={id}
                    value={draft.tags}
                    onChange={(event) => set("tags", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field label="Link do vídeo (opcional)">
                {(id) => (
                  <input
                    id={id}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={draft.videoUrl}
                    onChange={(event) => set("videoUrl", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field label="Link original (opcional)">
                {(id) => (
                  <input
                    id={id}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={draft.originalUrl}
                    onChange={(event) => set("originalUrl", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <label className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3 text-sm font-medium">
                Destacar na vitrine
                <Switch
                  checked={draft.featured}
                  onCheckedChange={(checked) => set("featured", checked)}
                />
              </label>
              <button type="submit" className={`${primaryButton} w-full`} disabled={save.isPending}>
                {save.isPending ? "Salvando…" : "Salvar produto"}
              </button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
