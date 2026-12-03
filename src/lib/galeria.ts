import { artistHref, decadeHref, keywordHref, techniqueHref, themeHref, type Catalog } from "./catalog";
import type { ImageRef, Work } from "./types";

export const galleryModes = [
  { id: "obras", label: "Obras", title: "Obras", searchLabel: "Buscar por título", indexHref: "/obras-por-titulo", indexLabel: "Índice por título" },
  { id: "autor", label: "Por autor", title: "Autores", searchLabel: "Buscar autores", indexHref: "/artistas", indexLabel: "Índice de artistas A–Z" },
  { id: "tecnica", label: "Por técnica", title: "Técnicas", searchLabel: "Buscar técnicas y variantes", indexHref: "/tecnicas", indexLabel: "Índice de técnicas" },
  { id: "tematica", label: "Por temática", title: "Temáticas", searchLabel: "Buscar temáticas", indexHref: "/tematicas", indexLabel: "Índice de temáticas" },
  { id: "decada", label: "Por década", title: "Décadas", searchLabel: "Buscar una década", indexHref: "/obras-por-anio", indexLabel: "Cronología completa" },
  { id: "palabra-clave", label: "Palabras clave", title: "Palabras clave", searchLabel: "Buscar palabras clave", indexHref: "/palabras-clave", indexLabel: "Índice de palabras clave" },
] as const;

export type GalleryMode = (typeof galleryModes)[number]["id"];

export function galleryHref(mode: GalleryMode = "obras") {
  return mode === "obras" ? "/galeria" : `/galeria?por=${mode}`;
}

interface GalleryEntry {
  id: string;
  title: string;
  href: string;
  count: number;
}

export interface GalleryGroup extends GalleryEntry {
  image?: ImageRef;
  searchTerms?: string[];
  variants?: GalleryEntry[];
}

function coversBy<Key>(works: Work[], groupOf: (work: Work) => Key | undefined) {
  const covers = new Map<Key, ImageRef>();
  for (const work of works) {
    if (!work.image) continue;
    const group = groupOf(work);
    if (group !== undefined && !covers.has(group)) covers.set(group, work.image);
  }
  return covers;
}

export function galleryGroups(catalog: Catalog, mode: Exclude<GalleryMode, "obras">): GalleryGroup[] {
  switch (mode) {
    case "autor":
      return catalog.artists.map((artist) => {
        const works = catalog.worksOf(artist.id);
        return {
          id: artist.id, title: artist.name, href: artistHref(artist.id), count: works.length,
          image: artist.image ?? works.find((work) => work.image)?.image,
          searchTerms: [artist.sortName],
        };
      });
    case "tecnica": {
      const covers = coversBy(catalog.works, (work) => work.technique?.split("/")[0]);
      return catalog.techniques.filter((family) => family.count > 0).map((family) => {
        const variants = family.children?.filter((variant) => variant.count > 0).map((variant) => ({
          id: variant.path, title: variant.name, href: techniqueHref(variant.path), count: variant.count,
        }));
        return {
          id: family.path, title: family.name, href: techniqueHref(family.path), count: family.count,
          image: covers.get(family.path), variants, searchTerms: variants?.map((variant) => variant.title),
        };
      });
    }
    case "tematica": {
      const covers = coversBy(catalog.works, (work) => work.theme);
      return catalog.themes.filter((theme) => theme.count > 0).map((theme) => ({
        id: theme.slug, title: theme.name, href: themeHref(theme.slug), count: theme.count, image: covers.get(theme.slug),
      }));
    }
    case "decada": {
      const covers = coversBy(catalog.works, (work) => work.yearNum ? Math.floor(work.yearNum / 10) * 10 : undefined);
      return catalog.decades.map(({ decade, count }) => ({
        id: String(decade), title: `${decade}–${decade + 9}`, href: decadeHref(decade), count, image: covers.get(decade),
      }));
    }
    case "palabra-clave":
      return catalog.keywords.map((keyword) => ({
        id: keyword.slug, title: keyword.name, href: keywordHref(keyword.name), count: keyword.works.length,
        image: keyword.works.find((work) => work.image)?.image,
      }));
  }
}
