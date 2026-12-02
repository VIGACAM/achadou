import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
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
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { explainError, toSlug } from "./format";
import { ConfirmDelete, Field, ImageField, Thumb, fieldClass, ghostButton, primaryButton } from "./ui";

type Marketplace = Tables<"marketplaces">;

interface Draft {
  id: string | null;
  name: string;
  category: string;
  description: string;
  ctaLabel: string;
  url: string;
  target: string;
  glow: string;
  sortOrder: string;
  imageUrl: string | null;
  available: boolean;
  active: boolean;
}

const GLOWS = [
  { value: "#FF641F", label: "Laranja" },
  { value: "#00E5FF", label: "Ciano" },
];

function toDraft(item: Marketplace): Draft {
  return {
    id: item.id,
    name: item.name,
    category: item.category ?? "",
    description: item.description,
    ctaLabel: item.cta_label,
    url: item.url ?? "",
    target: item.target,
    glow: item.glow.toUpperCase(),
    sortOrder: String(item.sort_order),
    imageUrl: item.image_url,
    available: item.status === "available",
    active: item.active,
  };
}

/** The universes of the Explore ring: every one saved here gets the same card and the same effect. */
export function MarketplacesTab() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const marketplaces = useQuery({
    queryKey: ["admin", "marketplaces"],
    queryFn: async () => {
      const { data, error } = await supabase.from("marketplaces").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["destinations"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog-facets"] });
  };

  const save = useMutation({
    mutationFn: async (input: Draft) => {
      const name = input.name.trim();
      if (!name) throw new Error("Informe o nome.");
      const url = input.url.trim();
      if (url && input.target === "external" && !/^https:\/\/\S+$/.test(url))
        throw new Error("O link precisa começar com https://");
      if (url && input.target === "internal" && !/^\/[^/\s]\S*$/.test(url))
        throw new Error("Um link interno começa com /, por exemplo /explorar");
      const values = {
        name,
        category: input.category.trim() || null,
        description: input.description.trim(),
        cta_label: input.ctaLabel.trim() || "Explorar",
        url: url || null,
        target: input.target,
        glow: input.glow,
        sort_order: Number.parseInt(input.sortOrder, 10) || 0,
        image_url: input.imageUrl,
        status: input.available ? "available" : "coming_soon",
        active: input.active,
      };
      const { error } = input.id
        ? await supabase.from("marketplaces").update(values).eq("id", input.id)
        : await supabase
            .from("marketplaces")
            .insert({ ...values, slug: toSlug(name) || crypto.randomUUID().slice(0, 8) });
      if (error) throw new Error(explainError(error.message));
    },
    onSuccess: () => {
      toast.success("Universo salvo.");
      setDraft(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("marketplaces").delete().eq("id", id);
      if (error) throw new Error(explainError(error.message));
    },
    onSuccess: () => {
      toast.success("Universo excluído.");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  const nextOrder = (marketplaces.data ?? []).reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;

  return (
    <section aria-labelledby="marketplaces-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="marketplaces-title" className="font-display text-2xl font-bold tracking-[-0.03em]">
          Universos
        </h2>
        <button
          type="button"
          className={primaryButton}
          onClick={() =>
            setDraft({
              id: null,
              name: "",
              category: "",
              description: "",
              ctaLabel: "Explorar",
              url: "",
              target: "external",
              glow: "#FF641F",
              sortOrder: String(nextOrder),
              imageUrl: null,
              available: false,
              active: true,
            })
          }
        >
          <Plus className="size-4" aria-hidden />
          Novo universo
        </button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        São os cartões do carrossel da página inicial. Os bloqueados aparecem como “Liberado em
        breve”.
      </p>

      {marketplaces.isLoading ? (
        <p className="mt-8 text-sm text-muted-foreground">Carregando…</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {(marketplaces.data ?? []).map((item) => (
            <li key={item.id} className="py-4">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <Thumb url={item.image_url} className="h-20 w-16" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {item.name}
                    {item.category ? <span className="text-primary"> {item.category}</span> : null}
                  </p>
                  <p
                    className={
                      item.status === "available"
                        ? "mt-1 flex items-center gap-1.5 text-xs font-medium text-accent"
                        : "mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground/60"
                    }
                  >
                    {item.status === "available" ? null : <Lock className="size-3" aria-hidden />}
                    {item.status === "available" ? "Liberado" : "Liberado em breve"}
                    {item.active ? "" : " · Oculto"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.url ?? "Sem link ainda"}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={ghostButton} onClick={() => setDraft(toDraft(item))}>
                  <Pencil className="size-3.5" aria-hidden />
                  Editar
                </button>
                <ConfirmDelete title={`Excluir “${item.name}”?`} onConfirm={() => remove.mutate(item.id)}>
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
            <DialogTitle>{draft?.id ? "Editar universo" : "Novo universo"}</DialogTitle>
            <DialogDescription>
              A foto é ajustada sozinha para o tamanho dos outros cartões.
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
                    maxLength={60}
                    value={draft.name}
                    onChange={(event) => set("name", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field label="Complemento (opcional)" hint="Aparece ao lado do nome, como “Cursos”.">
                {(id) => (
                  <input
                    id={id}
                    maxLength={40}
                    value={draft.category}
                    onChange={(event) => set("category", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field label="Descrição">
                {(id) => (
                  <input
                    id={id}
                    maxLength={140}
                    value={draft.description}
                    onChange={(event) => set("description", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <ImageField
                label="Foto do cartão"
                mode="card"
                value={draft.imageUrl}
                onChange={(url) => set("imageUrl", url)}
              />
              <Field label="Texto do botão">
                {(id) => (
                  <input
                    id={id}
                    maxLength={40}
                    value={draft.ctaLabel}
                    onChange={(event) => set("ctaLabel", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Para onde leva">
                  {(id) => (
                    <select
                      id={id}
                      value={draft.target}
                      onChange={(event) => set("target", event.target.value)}
                      className={fieldClass}
                    >
                      <option value="external">Outro site</option>
                      <option value="internal">Página da Achadou</option>
                    </select>
                  )}
                </Field>
                <Field label="Luz do cartão">
                  {(id) => (
                    <select
                      id={id}
                      value={draft.glow}
                      onChange={(event) => set("glow", event.target.value)}
                      className={fieldClass}
                    >
                      {GLOWS.map((glow) => (
                        <option key={glow.value} value={glow.value}>
                          {glow.label}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              </div>
              <Field
                label="Link"
                hint="Sem link, o botão mostra “Link em breve” e não leva a lugar nenhum."
              >
                {(id) => (
                  <input
                    id={id}
                    inputMode="url"
                    placeholder={draft.target === "internal" ? "/explorar" : "https://"}
                    value={draft.url}
                    onChange={(event) => set("url", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <Field label="Ordem no carrossel">
                {(id) => (
                  <input
                    id={id}
                    inputMode="numeric"
                    value={draft.sortOrder}
                    onChange={(event) => set("sortOrder", event.target.value)}
                    className={fieldClass}
                  />
                )}
              </Field>
              <label className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3 text-sm font-medium">
                Liberado
                <Switch
                  checked={draft.available}
                  onCheckedChange={(checked) => set("available", checked)}
                />
              </label>
              <label className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3 text-sm font-medium">
                Visível no site
                <Switch checked={draft.active} onCheckedChange={(checked) => set("active", checked)} />
              </label>
              <button type="submit" className={`${primaryButton} w-full`} disabled={save.isPending}>
                {save.isPending ? "Salvando…" : "Salvar universo"}
              </button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
