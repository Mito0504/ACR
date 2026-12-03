import sharp from "sharp";
import { isValidKey, storage } from "@/lib/storage";
import { PORTADA_PREFIJO } from "@/lib/portada";
import { publicWebp } from "@/lib/marca-agua";

/** Sirve las imágenes subidas desde el panel (solo las de «portada/»). */
export async function GET(_: Request, { params }: { params: Promise<{ ruta: string[] }> }) {
  const clave = (await params).ruta.join("/");
  if (!clave.startsWith(PORTADA_PREFIJO) || !isValidKey(clave)) return new Response("No encontrado", { status: 404 });
  const data = await storage().get(clave);
  if (!data) return new Response("No encontrado", { status: 404 });
  const view = await publicWebp(sharp(data, { limitInputPixels: 12_000_000 }), 560);
  return new Response(new Uint8Array(view), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
