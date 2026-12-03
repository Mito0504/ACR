import type { MetadataRoute } from "next";
import { getCatalog, workHref } from "@/lib/catalog";
import { publishedArticles } from "@/lib/articles";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [catalog, articles] = await Promise.all([getCatalog(), publishedArticles()]);
  const u = (p: string) => `${SITE.url}${p}`;
  return [
    ...["/", "/galeria", "/artistas", "/obras-por-titulo", "/obras-por-anio", "/tecnicas", "/tematicas", "/palabras-clave", "/revista", "/recorridos", "/acerca-de-pincel"].map((p) => ({ url: u(p) })),
    ...articles.map((a) => ({ url: u(`/revista/${a.slug}`), lastModified: a.updated })),
    ...catalog.artists.map((a) => ({ url: u(`/artistas/${a.id}`) })),
    ...catalog.works.map((w) => ({ url: u(workHref(w)) })),
  ];
}
