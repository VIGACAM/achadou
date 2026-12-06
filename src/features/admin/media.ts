import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "product-media";
const PREFIX = "/api/media/";

/** "card" images are cropped to the 4:5 size every universe card uses; product photos are only scaled down. */
export type ImageMode = "product" | "card";

function drawTo(bitmap: ImageBitmap, mode: ImageMode): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  if (mode === "card") {
    canvas.width = 896;
    canvas.height = 1120;
    const scale = Math.max(896 / bitmap.width, 1120 / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(bitmap, (896 - width) / 2, (1120 - height) / 2, width, height);
  } else {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

/** Optimises an image in the browser, stores it and returns the address to save on the record. */
export async function uploadImage(file: File, mode: ImageMode): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  const bitmap = await createImageBitmap(file);
  const canvas = drawTo(bitmap, mode);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.86),
  );
  if (!blob) throw new Error("Não foi possível preparar a imagem.");
  const extension = blob.type === "image/webp" ? "webp" : "png";
  const name = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(name, blob, { contentType: blob.type, cacheControl: "3600" });
  if (error) throw new Error("Não foi possível enviar a imagem.");
  return `${PREFIX}${name}`;
}

/** Removes a stored image that no record uses any more. Addresses outside the storage are ignored. */
export async function removeImage(url: string | null | undefined) {
  if (!url?.startsWith(PREFIX)) return;
  await supabase.storage.from(BUCKET).remove([url.slice(PREFIX.length)]);
}

/** An address the signed-in admin can display, including images of products not published yet. */
export function useMediaUrl(url: string | null | undefined) {
  const stored = url?.startsWith(PREFIX) ? url.slice(PREFIX.length) : null;
  const query = useQuery({
    queryKey: ["admin-media", stored],
    enabled: stored !== null,
    // Short-lived on purpose: a link handed out stops working minutes after access is removed.
    staleTime: 3 * 60_000,
    gcTime: 4 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.storage.from(BUCKET).createSignedUrl(stored ?? "", 300);
      return data?.signedUrl ?? null;
    },
  });
  if (!url) return null;
  return stored ? (query.data ?? null) : url;
}
