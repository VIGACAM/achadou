import { Link } from "@tanstack/react-router";
import { openConsent } from "@/lib/consent";

const linkClass = "inline-flex h-11 items-center underline-offset-4 hover:underline";

/** The legal links every public page ends with. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-xs text-muted-foreground">
      <nav aria-label="Informações legais" className="mx-auto flex max-w-6xl flex-wrap gap-x-5">
        <Link to="/privacidade" className={linkClass}>Privacidade</Link>
        <Link to="/cookies" className={linkClass}>Cookies</Link>
        <Link to="/termos" className={linkClass}>Termos de uso</Link>
        <Link to="/afiliados" className={linkClass}>Links de afiliado</Link>
        <button type="button" className={linkClass} onClick={openConsent}>
          Preferências de privacidade
        </button>
      </nav>
    </footer>
  );
}
