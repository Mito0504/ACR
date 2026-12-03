import { contentTypeFor, isValidKey, storage } from "@/lib/storage";
import { PORTADA_PREFIJO } from "@/lib/portada";

/** Sirve las imágenes subidas desde el panel (solo las de «portada/»). */
export async function GET(_: Request, { params }: { params: Promise<{ ruta: string[] }> }) {
  const clave = (await params).ruta.join("/");
  if (!clave.startsWith(PORTADA_PREFIJO) || !isValidKey(clave)) return new Response("No encontrado", { status: 404 });
  const data = await storage().get(clave);
  if (!data) return new Response("No encontrado", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": contentTypeFor(clave),
      // El nombre de archivo cambia con cada subida, así que puede guardarse para siempre.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
