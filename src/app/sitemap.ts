import type { MetadataRoute } from "next";
import { artistHref, getCatalog, keywordHref, techniqueHref, themeHref, workHref } from "@/lib/catalog";
import { publishedArticles } from "@/lib/articles";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [catalog, articles] = await Promise.all([getCatalog(), publishedArticles()]);
  const entry = (path: string) => ({ url: new URL(path, SITE.url).href });
  return [
    ...["/", "/galeria", "/artistas", "/obras-por-titulo", "/obras-por-anio", "/tecnicas", "/tematicas", "/palabras-clave", "/revista", "/recorridos", "/acerca-de-pincel", "/creditos", "/contacto"].map(entry),
    ...articles.map((a) => ({ ...entry(`/revista/${a.slug}`), lastModified: a.updated })),
    ...catalog.artists.map((a) => entry(artistHref(a.id))),
    ...catalog.works.map((w) => ({ ...entry(workHref(w)), images: w.image ? [new URL(w.image.thumb ?? w.image.url, SITE.url).href] : undefined })),
    ...catalog.techniques.flatMap((term) => [term, ...(term.children ?? [])]).filter((term) => term.count).map((term) => entry(techniqueHref(term.path))),
    ...catalog.themes.filter((term) => term.count).map((term) => entry(themeHref(term.slug))),
    ...catalog.keywords.map((term) => entry(keywordHref(term.name))),
    ...catalog.recorridos.map((route) => entry(`/recorridos/${route.id}`)),
  ];
}
