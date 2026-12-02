import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { AccessTab, CategoriesTab, SynonymsTab } from "./lists-tab";
import { MarketplacesTab } from "./marketplaces-tab";
import { ProductsTab } from "./products-tab";
import { ghostButton } from "./ui";

/** The private panel. Every table also refuses writes from anyone who is not an admin. */
export function AdminPanel() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const access = useQuery({
    queryKey: ["admin-access"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      if (!user) return { email: "", admin: false };
      const email = (user.email ?? "").toLowerCase();
      const role = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (role.data === true) return { email, admin: true };
      // First visit of an invited e-mail: the invitation becomes the admin role.
      const claim = await supabase.rpc("claim_admin_invite");
      return { email, admin: claim.data === true };
    },
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-4xl items-center justify-between gap-3 px-5">
          <Link to="/" aria-label="Achadou — início" className="rounded-md">
            <Logo />
          </Link>
          <button type="button" className={ghostButton} onClick={() => void signOut()}>
            <LogOut className="size-3.5" aria-hidden />
            Sair
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 pt-8 pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <p className="text-[0.6875rem] font-medium tracking-[0.22em] text-foreground/70 uppercase">
          Achadou <span className="text-primary">/</span> Admin
        </p>
        {access.isLoading ? (
          <p className="mt-8 text-sm text-muted-foreground">Conferindo o seu acesso…</p>
        ) : !access.data?.admin ? (
          <div className="mt-8 max-w-md">
            <h1 className="font-display text-3xl font-bold tracking-[-0.03em]">
              Esta conta não tem acesso.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {access.data?.email ? `Você entrou como ${access.data.email}. ` : ""}
              Peça um convite a quem administra a Achadou ou entre com outra conta.
            </p>
          </div>
        ) : (
          <Tabs defaultValue="products" className="mt-5">
            <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none]">
              <TabsList className="h-12 w-max">
                <TabsTrigger value="products" className="h-10 px-4">Produtos</TabsTrigger>
                <TabsTrigger value="marketplaces" className="h-10 px-4">Universos</TabsTrigger>
                <TabsTrigger value="categories" className="h-10 px-4">Categorias</TabsTrigger>
                <TabsTrigger value="synonyms" className="h-10 px-4">Sinônimos</TabsTrigger>
                <TabsTrigger value="access" className="h-10 px-4">Acessos</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="products" className="mt-6"><ProductsTab /></TabsContent>
            <TabsContent value="marketplaces" className="mt-6"><MarketplacesTab /></TabsContent>
            <TabsContent value="categories" className="mt-6"><CategoriesTab /></TabsContent>
            <TabsContent value="synonyms" className="mt-6"><SynonymsTab /></TabsContent>
            <TabsContent value="access" className="mt-6">
              <AccessTab ownEmail={access.data.email} />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
