import { tile, TilesBusy } from "@/lib/teselas";

export async function GET(_: Request, { params }: { params: Promise<{ grupo: string; carpeta: string; pieza: string }> }) {
  const { grupo, carpeta, pieza } = await params;
  try {
    const data = await tile(grupo, carpeta, pieza);
    if (!data) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex" } });
  } catch (error) {
    if (!(error instanceof TilesBusy)) console.error("No se pudo servir la tesela", error);
    return new Response(null, { status: 503, headers: { "Retry-After": "1", "Cache-Control": "no-store" } });
  }
}
