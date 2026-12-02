import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Entrar — Achadou" },
      { name: "description", content: "Acesso ao painel de administração da Achadou." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Entrar — Achadou" },
      { property: "og:description", content: "Acesso ao painel de administração da Achadou." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const GOOGLE_LOGO = (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
  </svg>
);

// Google's dark-theme button colours, as its branding rules require.
const PROVIDER_BUTTON = {
  backgroundColor: "#131314",
  borderColor: "#8E918F",
  color: "#E3E3E3",
} as const;

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const signIn = async (provider: "google" | "lovable") => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Não foi possível entrar. Tente de novo.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/admin" });
  };

  const buttonClass =
    "flex h-13 w-full items-center justify-center gap-2.5 rounded-full border px-3 text-sm font-medium disabled:opacity-60";

  return (
    <main className="grid min-h-svh place-items-center bg-background px-5 text-foreground">
      <div className="w-full max-w-sm text-center">
        <Link to="/" aria-label="Achadou — início" className="inline-block rounded-md">
          <Logo />
        </Link>
        <h1 className="mt-8 font-display text-3xl font-bold tracking-[-0.03em]">Painel da Achadou</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Área restrita a quem administra a vitrine. Visitantes não precisam de conta.
        </p>
        <div className="mt-8 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void signIn("google")}
            className={buttonClass}
            style={PROVIDER_BUTTON}
          >
            {GOOGLE_LOGO}
            Continuar com Google
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void signIn("lovable")}
            className={buttonClass}
            style={PROVIDER_BUTTON}
          >
            <LovableMark className="size-[18px]" />
            Continuar com Lovable
          </button>
        </div>
      </div>
    </main>
  );
}
