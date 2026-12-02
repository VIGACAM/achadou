import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { explainError, splitList, toSlug } from "./format";
import { ConfirmDelete, fieldClass, primaryButton } from "./ui";

interface Row {
  key: string;
  title: string;
  note?: string;
  locked?: boolean;
}

function SimpleList({
  title,
  intro,
  inputLabel,
  placeholder,
  addLabel,
  queryKey,
  load,
  add,
  remove,
}: {
  title: string;
  intro: string;
  inputLabel: string;
  placeholder: string;
  addLabel: string;
  queryKey: string;
  load: () => Promise<Row[]>;
  add: (text: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const rows = useQuery({ queryKey: ["admin", queryKey], queryFn: load });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog-facets"] });
  };
  const create = useMutation({
    mutationFn: add,
    onSuccess: () => {
      setText("");
      toast.success("Salvo.");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const destroy = useMutation({
    mutationFn: remove,
    onSuccess: () => {
      toast.success("Removido.");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <section>
      <h2 className="font-display text-2xl font-bold tracking-[-0.03em]">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{intro}</p>
      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) create.mutate(text.trim());
        }}
      >
        <input
          aria-label={inputLabel}
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={fieldClass}
        />
        <button type="submit" className={`${primaryButton} shrink-0`} disabled={create.isPending}>
          {addLabel}
        </button>
      </form>
      {rows.isLoading ? (
        <p className="mt-6 text-sm text-muted-foreground">Carregando…</p>
      ) : (rows.data ?? []).length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">Nada cadastrado ainda.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {(rows.data ?? []).map((row) => (
            <li
              key={row.key}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{row.title}</p>
                {row.note ? <p className="mt-0.5 text-xs text-muted-foreground">{row.note}</p> : null}
              </div>
              {row.locked ? null : (
                <ConfirmDelete
                  title={`Remover “${row.title}”?`}
                  onConfirm={() => destroy.mutate(row.key)}
                >
                  <button
                    type="button"
                    aria-label={`Remover ${row.title}`}
                    className="grid size-11 place-items-center rounded-full border border-border"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </ConfirmDelete>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const fail = (message: string): never => {
  throw new Error(explainError(message));
};

export function CategoriesTab() {
  return (
    <SimpleList
      title="Categorias"
      intro="Ajudam o visitante a filtrar a vitrine."
      inputLabel="Nome da categoria"
      placeholder="Ex.: Casa e cozinha"
      addLabel="Adicionar"
      queryKey="categories"
      load={async () => {
        const { data, error } = await supabase.from("categories").select("id, name").order("name");
        if (error) fail(error.message);
        return (data ?? []).map((item) => ({ key: item.id, title: item.name }));
      }}
      add={async (text) => {
        const slug = toSlug(text);
        if (!slug) throw new Error("Informe um nome.");
        const { error } = await supabase.from("categories").insert({ name: text, slug });
        if (error) fail(error.message);
      }}
      remove={async (key) => {
        const { error } = await supabase.from("categories").delete().eq("id", key);
        if (error) fail(error.message);
      }}
    />
  );
}

export function SynonymsTab() {
  return (
    <SimpleList
      title="Sinônimos da busca"
      intro="Palavras que a busca trata como iguais. Quem procurar por uma encontra produtos com as outras."
      inputLabel="Palavras equivalentes"
      placeholder="Ex.: mochila, bolsa, bag"
      addLabel="Adicionar grupo"
      queryKey="synonyms"
      load={async () => {
        const { data, error } = await supabase
          .from("search_synonyms")
          .select("id, terms")
          .order("created_at");
        if (error) fail(error.message);
        return (data ?? []).map((item) => ({ key: item.id, title: item.terms.join(", ") }));
      }}
      add={async (text) => {
        const terms = splitList(text, /,/);
        if (terms.length < 2) throw new Error("Informe pelo menos duas palavras, separadas por vírgula.");
        const { error } = await supabase.from("search_synonyms").insert({ terms });
        if (error) fail(error.message);
      }}
      remove={async (key) => {
        const { error } = await supabase.from("search_synonyms").delete().eq("id", key);
        if (error) fail(error.message);
      }}
    />
  );
}

export function AccessTab({ ownEmail }: { ownEmail: string }) {
  return (
    <SimpleList
      title="Quem tem acesso"
      intro="Cada e-mail convidado entra no painel com a própria conta Google ou Lovable. O acesso vale a partir da primeira entrada."
      inputLabel="E-mail para convidar"
      placeholder="nome@gmail.com"
      addLabel="Convidar"
      queryKey="access"
      load={async () => {
        const { data, error } = await supabase
          .from("admin_invites")
          .select("email, claimed_at")
          .order("created_at");
        if (error) fail(error.message);
        return (data ?? []).map((item) => ({
          key: item.email,
          title: item.email,
          note:
            item.email === ownEmail
              ? "Você"
              : item.claimed_at
                ? "Acesso ativo"
                : "Convidado, ainda não entrou",
          locked: item.email === ownEmail,
        }));
      }}
      add={async (text) => {
        const email = text.toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Informe um e-mail válido.");
        const { error } = await supabase.from("admin_invites").insert({ email });
        if (error) fail(error.message);
      }}
      remove={async (key) => {
        const { error } = await supabase.rpc("revoke_admin_access", { _email: key });
        if (error) throw new Error("Não foi possível remover o acesso.");
      }}
    />
  );
}
