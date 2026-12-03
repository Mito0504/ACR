import { addAbortSignal, Readable } from "node:stream";
import { isAdmin } from "@/lib/auth";
import { openOriginal, photoKey, readArchivedPhoto, PhotoArchiveBusy } from "@/lib/archivo-fotos";
import { photoIdPattern, PHOTO_TYPES } from "@/lib/foto-rutas";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string; variante: string }> };

const hidden = { "Cache-Control": "private, no-store" };
const missing = () => new Response(null, { status: 404, headers: hidden });

function imageResponse(body: Readable | null, type: string, publicPhoto: boolean, extra?: Record<string, string>) {
  const stream = body && Readable.toWeb(body, { strategy: { highWaterMark: 64 * 1024, size: (chunk: Uint8Array) => chunk.byteLength } });
  return new Response(stream as ReadableStream<Uint8Array> | null, {
    headers: {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": publicPhoto ? "public, max-age=3600" : hidden["Cache-Control"],
      ...extra,
    },
  });
}

export async function GET(request: Request, { params }: Context) {
  const { id, variante } = await params;
  if (!photoIdPattern.test(id)) return missing();

  try {
    const head = request.method === "HEAD";
    if (variante === "miniatura.webp" || variante === "vista.webp") {
      const key = photoKey(id, variante);
      if (head) return (await storage().exists(key)) ? imageResponse(null, "image/webp", true) : missing();
      const body = await storage().open(key);
      return body ? imageResponse(addAbortSignal(request.signal, body), "image/webp", true) : missing();
    }

    if (!/^original\.(?:jpg|png|webp|avif|tiff|gif)$/.test(variante)) return missing();
    const publicPhoto = await storage().exists(photoKey(id, "original-publico"));
    if (!publicPhoto && !(await isAdmin())) return missing();
    const photo = await readArchivedPhoto(id);
    if (!photo || variante !== `original.${photo.format}`) return missing();

    const download = photo.format === "tiff" || new URL(request.url).searchParams.get("descargar") === "1";
    const headers = {
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="foto-${id.slice(0, 12)}.${photo.format}"`,
      "X-Robots-Tag": "noindex",
      ...(publicPhoto ? {} : { "Cross-Origin-Resource-Policy": "same-origin" }),
    };
    const body = head ? null : await openOriginal(id, photo, request.signal);
    return imageResponse(body, PHOTO_TYPES[photo.format], publicPhoto, headers);
  } catch (error) {
    if (!(error instanceof PhotoArchiveBusy) && !request.signal.aborted) console.error("No se pudo servir la foto", error);
    return new Response(null, { status: 503, headers: { ...hidden, "Retry-After": "3" } });
  }
}

export const HEAD = GET;
