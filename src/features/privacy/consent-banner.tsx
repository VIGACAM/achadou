import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { CONSENT_OPEN, readConsent, saveConsent } from "@/lib/consent";

const choice =
  "h-12 flex-1 rounded-full border border-foreground/30 px-4 text-sm font-semibold text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-accent";

/**
 * Asks once whether usage statistics may be collected. Refusing is as easy as accepting, nothing
 * optional is on by default, and the site works the same either way.
 */
export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [stats, setStats] = useState(false);

  useEffect(() => {
    if (readConsent() === null) setOpen(true);
    const reopen = () => {
      setStats(readConsent()?.stats ?? false);
      setCustom(true);
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN, reopen);
    return () => window.removeEventListener(CONSENT_OPEN, reopen);
  }, []);

  if (!open) return null;
  const decide = (value: boolean) => {
    saveConsent(value);
    setOpen(false);
    setCustom(false);
  };

  return (
    <section
      role="dialog"
      aria-label="Privacidade"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-md animate-in slide-in-from-bottom-4 duration-500 motion-reduce:animate-none"
    >
      <div className="mx-auto max-w-2xl">
        <p className="text-sm leading-relaxed text-foreground/85">
          A Achadou funciona sem cadastro. Com a sua permissão, registramos de forma anônima as
          páginas, buscas e cliques para melhorar a vitrine.{" "}
          <Link to="/cookies" className="text-accent underline underline-offset-4">
            Saiba mais
          </Link>
        </p>
        {custom ? (
          <div className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">Necessários</p>
                <p className="text-xs text-muted-foreground">Guardam esta escolha. Sempre ativos.</p>
              </div>
              <Switch checked disabled aria-label="Necessários, sempre ativos" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">Estatísticas</p>
                <p className="text-xs text-muted-foreground">
                  Páginas vistas, buscas e cliques, sem identificar você.
                </p>
              </div>
              <Switch checked={stats} onCheckedChange={setStats} aria-label="Estatísticas" />
            </div>
          </div>
        ) : null}
        <div className="mt-4 flex gap-2">
          {custom ? (
            <button type="button" className={choice} onClick={() => decide(stats)}>
              Salvar escolha
            </button>
          ) : (
            <>
              <button type="button" className={choice} onClick={() => decide(false)}>
                Recusar
              </button>
              <button type="button" className={choice} onClick={() => decide(true)}>
                Aceitar
              </button>
            </>
          )}
        </div>
        {custom ? null : (
          <button
            type="button"
            onClick={() => setCustom(true)}
            className="mt-1 h-11 w-full text-xs text-muted-foreground underline underline-offset-4"
          >
            Personalizar
          </button>
        )}
      </div>
    </section>
  );
}
