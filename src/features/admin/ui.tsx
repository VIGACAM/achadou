import { ImagePlus, Loader2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { uploadImage, useMediaUrl, type ImageMode } from "./media";

export const fieldClass =
  "h-12 w-full rounded-xl border border-border bg-card px-3.5 text-base text-foreground outline-hidden placeholder:text-muted-foreground focus:border-accent";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      {children(id)}
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Thumb({ url, className }: { url: string | null; className?: string }) {
  const src = useMediaUrl(url);
  return (
    <div className={cn("shrink-0 overflow-hidden rounded-xl bg-muted", className)}>
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : null}
    </div>
  );
}

export function ImageField({
  label,
  value,
  mode,
  onChange,
}: {
  label: string;
  value: string | null;
  mode: ImageMode;
  onChange: (url: string | null) => void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-3">
        <Thumb url={value} className={mode === "card" ? "h-25 w-20" : "size-20"} />
        <div className="flex flex-col items-start gap-1">
          <label
            htmlFor={id}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-border px-4 text-sm font-medium focus-within:border-accent"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="size-4" aria-hidden />
            )}
            {value ? "Trocar foto" : "Enviar foto"}
            <input
              id={id}
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={busy}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                setBusy(true);
                try {
                  onChange(await uploadImage(file, mode));
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Falha no envio.");
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {value ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="h-9 px-1 text-xs text-muted-foreground underline underline-offset-4"
            >
              Remover foto
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ConfirmDelete({
  title,
  onConfirm,
  children,
}: {
  title: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Excluir</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground disabled:opacity-60";
export const ghostButton =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border px-4 text-sm font-medium text-foreground disabled:opacity-60";
