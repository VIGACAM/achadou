import markAsset from "@/assets/achadou-mark.webp.asset.json";
import { cn } from "@/lib/utils";

/** Achadou lockup: the bag mark with a live-text wordmark, sharp at any size. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <img
        src={markAsset.url}
        alt=""
        width={320}
        height={271}
        decoding="async"
        className="h-8 w-auto"
      />
      <span className="font-display text-[1.375rem] leading-none font-bold tracking-[-0.045em] text-foreground">
        achad<span className="text-primary">ou</span>
      </span>
    </span>
  );
}
