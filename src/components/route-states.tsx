import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="grid min-h-svh place-items-center bg-background px-5 text-center">
      <div className="max-w-sm">
        <h1 className="font-display text-2xl font-bold">Esta página não carregou</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tente de novo em instantes.</p>
        <button
          type="button"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
          className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-foreground"
        >
          Tentar de novo
        </button>
      </div>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="grid min-h-svh place-items-center bg-background px-5 text-center">
      <div className="max-w-sm">
        <h1 className="font-display text-2xl font-bold">Página não encontrada</h1>
        <Link
          to="/"
          className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-foreground"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
