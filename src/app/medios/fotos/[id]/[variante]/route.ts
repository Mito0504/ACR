import { Readable } from "node:stream";
import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { openOriginal, photoKey, readArchivedPhoto, PhotoArchiveBusy } from "@/lib/archivo-fotos";
import { photoIdPattern, PHOTO_TYPES } from "@/lib/foto-rutas";
import { markedPreview, publicWebp } from "@/lib/marca-agua";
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
      const marked = photoKey(id, markedPreview("miniatura.webp"));
      const older = photoKey(id, variante);
      const firstMark = photoKey(id, markedPreview("miniatura.webp", 1));
      if (head) return (await storage().exists(marked) || await storage().exists(older) || await storage().exists(firstMark))
        ? imageResponse(null, "image/webp", true) : missing();
      const bytes = await storage().get(marked);
      if (bytes) return imageResponse(Readable.from([bytes]), "image/webp", true);
      const legacy = await storage().get(older);
      const previous = legacy ?? await storage().get(firstMark);
      if (!previous) return missing();
      const view = await publicWebp(sharp(previous, { limitInputPixels: 5_000_000 }), 560, 82, !legacy);
      return imageResponse(Readable.from([view]), "image/webp", true);
    }

    if (!/^original\.(?:jpg|png|webp|avif|tiff|gif)$/.test(variante)) return missing();
    if (!(await isAdmin())) return missing();
    const photo = await readArchivedPhoto(id);
    if (!photo || variante !== `original.${photo.format}`) return missing();

    const headers = {
      "Content-Disposition": `attachment; filename="foto-${id.slice(0, 12)}.${photo.format}"`,
      "X-Robots-Tag": "noindex",
      "Cross-Origin-Resource-Policy": "same-origin",
    };
    const body = head ? null : await openOriginal(id, photo, request.signal);
    return imageResponse(body, PHOTO_TYPES[photo.format], false, headers);
  } catch (error) {
    if (!(error instanceof PhotoArchiveBusy) && !request.signal.aborted) console.error("No se pudo servir la foto", error);
    return new Response(null, { status: 503, headers: { ...hidden, "Retry-After": "3" } });
  }
}

export const HEAD = GET;
