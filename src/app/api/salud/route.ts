import { getCatalog } from "@/lib/catalog";
import { allArticles } from "@/lib/articles";
import { storage } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Sonda de arranque y verificación del despliegue. */
export async function GET() {
  try {
    const [catalog, articles] = await Promise.all([getCatalog(), allArticles()]);
    return Response.json(
      { ok: true, almacenamiento: storage().name, obras: catalog.works.length, artistas: catalog.artists.length, articulos: articles.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(error);
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
