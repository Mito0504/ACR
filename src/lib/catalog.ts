import base from "../../data/catalogo.json";
import museum from "../../data/museos-cr.json";
import { getJson } from "./storage";
import { fold, slugify } from "./text";
import { completePincelTerms, pincelArtistAlias, pincelArtistSlug, pincelTechnique, pincelTheme } from "./pincel";
import { applyEditions, editions } from "./ediciones";
import type { Artist, CatalogData, ImageRef, Recorrido, Term, Work } from "./types";

/**
 * Catálogo de obras y artistas.
 *
 * La selección documentada vive en data/catalogo.json (versionada). Una
 * importación desde FileMaker / PINCEL se guarda en el almacenamiento
 * (catalogo/catalogo.json) y, si existe, se combina con la base: los
 * identificadores importados reemplazan a los de la base.
 */
export const IMPORTED_KEY = "catalogo/catalogo.json";

const portraits: Readonly<Record<string, ImageRef>> = museum.portraits;
const seed: CatalogData = {
  ...(base as CatalogData),
  artists: [...base.artists.map((artist) => ({ ...artist, image: portraits[artist.id] ?? artist.image })), ...museum.artists],
  works: [...base.works, ...museum.works],
};

export interface Keyword {
  slug: string;
  name: string;
  works: Work[];
}

export interface TechniqueNode extends Term {
  path: string;
  count: number;
  children?: TechniqueNode[];
}

export interface Catalog {
  data: CatalogData;
  artists: Artist[];
  works: Work[];
  artist: (id: string) => Artist | undefined;
  work: (id: string) => Work | undefined;
  workByPincelId: (id: string) => Work | undefined;
  worksOf: (artistId: string) => Work[];
  techniques: TechniqueNode[];
  technique: (path: string) => { node: TechniqueNode; parent?: TechniqueNode } | undefined;
  themes: (Term & { count: number })[];
  theme: (slug: string) => (Term & { count: number }) | undefined;
  keywords: Keyword[];
  keyword: (slug: string) => Keyword | undefined;
  recorridos: Recorrido[];
  decades: { decade: number; count: number }[];
  yearRange: [number, number] | null;
}

function merge(baseData: CatalogData, imported: Partial<CatalogData> | null): CatalogData {
  if (!imported) return baseData;
  const byId = <T extends { id: string }>(a: T[], b: T[] = []) => {
    const map = new Map(a.map((x) => [x.id, x]));
    for (const x of b) map.set(x.id, x);
    return [...map.values()];
  };
  const bySlug = (a: Term[], b?: Term[]) => (b && b.length ? b : a);
  return {
    version: baseData.version,
    artists: byId(baseData.artists, imported.artists),
    works: byId(baseData.works, imported.works),
    techniques: bySlug(baseData.techniques, imported.techniques),
    themes: bySlug(baseData.themes, imported.themes),
    recorridos: byId(baseData.recorridos, imported.recorridos),
  };
}

const byTitle = (a: Work, b: Work) => a.title.localeCompare(b.title, "es");
export const byYear = (a: Work, b: Work) => (a.yearNum ?? 99999) - (b.yearNum ?? 99999) || byTitle(a, b);

function build(data: CatalogData): Catalog {
  const artists = [...data.artists].sort((a, b) => a.sortName.localeCompare(b.sortName, "es"));
  const works = [...data.works].sort(byTitle);
  const artistMap = new Map(artists.map((a) => [a.id, a]));
  const workMap = new Map(works.map((w) => [w.id, w]));
  const pincelWorkMap = new Map(works.flatMap((work) => work.pincelId ? [[work.pincelId, work] as const] : []));
  const worksByArtist = new Map<string, Work[]>();
  const byTechnique = new Map<string, number>();
  const byTheme = new Map<string, number>();
  const keywordMap = new Map<string, Keyword>();
  const decadeMap = new Map<number, number>();
  let min = Infinity;
  let max = -Infinity;

  for (const w of works) {
    for (const a of w.artists) {
      const byArtist = worksByArtist.get(a);
      if (byArtist) byArtist.push(w);
      else worksByArtist.set(a, [w]);
    }
    if (w.technique) {
      const [family] = w.technique.split("/");
      byTechnique.set(family, (byTechnique.get(family) ?? 0) + 1);
      if (w.technique !== family) byTechnique.set(w.technique, (byTechnique.get(w.technique) ?? 0) + 1);
    }
    if (w.theme) byTheme.set(w.theme, (byTheme.get(w.theme) ?? 0) + 1);
    for (const name of w.keywords ?? []) {
      const slug = slugify(name);
      if (!slug) continue;
      const entry = keywordMap.get(slug) ?? { slug, name, works: [] };
      entry.works.push(w);
      keywordMap.set(slug, entry);
    }
    if (w.yearNum) {
      const decade = Math.floor(w.yearNum / 10) * 10;
      decadeMap.set(decade, (decadeMap.get(decade) ?? 0) + 1);
      min = Math.min(min, w.yearNum);
      max = Math.max(max, w.yearNum);
    }
  }
  for (const list of worksByArtist.values()) list.sort(byYear);

  const techniques: TechniqueNode[] = data.techniques.map((t) => ({
    ...t,
    path: t.slug,
    count: byTechnique.get(t.slug) ?? 0,
    children: t.children?.map((c) => ({ slug: c.slug, name: c.name, path: `${t.slug}/${c.slug}`, count: byTechnique.get(`${t.slug}/${c.slug}`) ?? 0 })),
  }));
  const themes = data.themes.map((t) => ({ ...t, count: byTheme.get(t.slug) ?? 0 })).sort((a, b) => a.name.localeCompare(b.name, "es"));
  const keywords = [...keywordMap.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const keywordIndex = new Map(keywords.map((k) => [k.slug, k]));

  return {
    data,
    artists,
    works,
    artist: (id) => artistMap.get(id) ?? artistMap.get(pincelArtistSlug(id)) ?? artistMap.get(pincelArtistAlias(id)),
    work: (id) => workMap.get(id),
    workByPincelId: (id) => pincelWorkMap.get(id),
    worksOf: (id) => worksByArtist.get(id) ?? [],
    techniques,
    technique(path) {
      const [family, child] = path.split("/");
      const node = techniques.find((t) => t.slug === family);
      if (!node) return undefined;
      if (!child) return { node };
      const sub = node.children?.find((c) => c.slug === child);
      return sub ? { node: sub, parent: node } : undefined;
    },
    themes,
    theme: (slug) => themes.find((t) => t.slug === slug),
    keywords,
    keyword: (slug) => keywordIndex.get(slug),
    recorridos: data.recorridos,
    decades: [...decadeMap.entries()].sort((a, b) => a[0] - b[0]).map(([decade, count]) => ({ decade, count })),
    yearRange: Number.isFinite(min) ? [min, max] : null,
  };
}

let cache: { at: number; catalog: Catalog } | null = null;
let loading: Promise<Catalog> | null = null;
let generation = 0;
const TTL = 60_000;

export async function getCatalog(): Promise<Catalog> {
  if (cache && Date.now() - cache.at < TTL) return cache.catalog;
  if (loading) return loading;
  const expected = generation;
  const current: Promise<Catalog> = (async () => {
    let catalog: Catalog;
    try {
      const [imported, changes] = await Promise.all([getJson<Partial<CatalogData>>(IMPORTED_KEY), editions()]);
      catalog = build(applyEditions(completePincelTerms(merge(seed, imported)), changes));
    } catch (error) {
      console.error("No se pudo leer el catálogo importado", error);
      catalog = cache?.catalog ?? build(completePincelTerms(seed));
    }
    if (generation === expected) cache = { at: Date.now(), catalog };
    return catalog;
  })();
  loading = current;
  try {
    return await current;
  } finally {
    if (loading === current) loading = null;
  }
}

export function invalidateCatalog() {
  generation++;
  cache = null;
  loading = null;
}

/* ------------------------------ Direcciones ------------------------------ */

export const workHref = (w: Work) => `/artistas/${w.artists[0]}/${w.id}`;
export const artistHref = (id: string) => `/artistas/${id}`;
export const techniqueHref = (path: string) => `/tecnicas/${path}`;
export const themeHref = (slug: string) => `/tematicas/${slug}`;
export const keywordHref = (name: string) => `/palabras-clave/${slugify(name)}`;
export const decadeHref = (decade: number) => `/obras-por-anio?desde=${decade}&hasta=${decade + 9}&orden=anio-asc`;

export function lifeSpan(a: Artist) {
  if (!a.born && !a.died) return "";
  return `${a.born ?? "?"}–${a.died ?? ""}`;
}

export function techniqueLabel(catalog: Catalog, path?: string) {
  if (!path) return "";
  const found = catalog.technique(path);
  if (!found) return "";
  return found.parent ? `${found.parent.name} / ${found.node.name}` : found.node.name;
}

/* -------------------------------- Búsqueda ------------------------------- */

export interface Query {
  titulo?: string;
  /** Texto libre: título, autor, palabras clave, descripción. */
  q?: string;
  artista?: string;
  tematica?: string;
  tecnica?: string;
  /** Palabras clave separadas por coma (todas deben coincidir). */
  palabras?: string;
  desde?: number;
  hasta?: number;
  orden?: "titulo" | "anio-asc" | "anio-desc";
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const year = (v: string | undefined) => (v && /^\d{3,4}$/.test(v) ? Number(v) : undefined);

/**
 * Lee los parámetros de búsqueda. Acepta también los nombres de los
 * formularios de PINCEL (titulo, palabra_clave, field_anio_numerico_value[min]…),
 * para que los enlaces antiguos sigan funcionando.
 */
const filter = (v: string | string[] | undefined) => {
  const value = first(v);
  return value === "All" ? undefined : value;
};

export function usesLegacyFilters(sp: Record<string, string | string[] | undefined>) {
  return [sp.artista, sp.tecnica, sp.tematica].some((value) => /^(?:All|\d+)$/.test(first(value) ?? "")) ||
    Object.hasOwn(sp, "palabras_clave") || Object.hasOwn(sp, "field_anio_numerico_value[min]") || Object.hasOwn(sp, "field_anio_numerico_value[max]");
}

export function parseQuery(sp: Record<string, string | string[] | undefined>, catalog?: Catalog): Query {
  const orden = first(sp.orden) ?? (first(sp.sort_order) === "DESC" ? "anio-desc" : first(sp.sort_by) ? "anio-asc" : undefined);
  const artist = filter(sp.artista);
  const theme = filter(sp.tematica);
  const technique = filter(sp.tecnica);
  return {
    titulo: first(sp.titulo),
    q: first(sp.q),
    artista: artist ? catalog?.artist(artist)?.id ?? pincelArtistAlias(artist) : undefined,
    tematica: theme ? catalog?.theme(theme)?.slug ?? pincelTheme(theme) : undefined,
    tecnica: technique ? pincelTechnique(technique) : undefined,
    palabras: first(sp.palabras) ?? first(sp.palabras_clave) ?? first(sp.palabra_clave),
    desde: year(first(sp.desde) ?? first(sp["field_anio_numerico_value[min]"])),
    hasta: year(first(sp.hasta) ?? first(sp["field_anio_numerico_value[max]"])),
    orden: orden === "titulo" || orden === "anio-asc" || orden === "anio-desc" ? orden : undefined,
  };
}

export function hasFilters(q: Query) {
  return Boolean(q.titulo || q.q || q.artista || q.tematica || q.tecnica || q.palabras || q.desde || q.hasta);
}

export function searchWorks(catalog: Catalog, query: Query, from: Work[] = catalog.works): Work[] {
  const title = query.titulo ? fold(query.titulo) : null;
  const terms = query.q ? fold(query.q).split(/\s+/).filter(Boolean) : [];
  const keywords = query.palabras ? query.palabras.split(",").map((k) => slugify(k)).filter(Boolean) : [];
  const out = from.filter((w) => {
    if (title && !fold(w.title).includes(title)) return false;
    if (query.artista && !w.artists.includes(query.artista)) return false;
    if (query.tematica && w.theme !== query.tematica) return false;
    if (query.tecnica && !(w.technique === query.tecnica || w.technique?.startsWith(`${query.tecnica}/`))) return false;
    if (query.desde && !(w.yearNum && w.yearNum >= query.desde)) return false;
    if (query.hasta && !(w.yearNum && w.yearNum <= query.hasta)) return false;
    if (keywords.length) {
      const own = new Set((w.keywords ?? []).map(slugify));
      if (!keywords.every((k) => own.has(k))) return false;
    }
    if (terms.length) {
      const hay = fold(
        [w.title, ...w.artists.map((a) => catalog.artist(a)?.name ?? a), ...(w.keywords ?? []), w.description ?? "", w.notes ?? "", w.collection ?? ""].join(" "),
      );
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  if (query.orden === "anio-asc") out.sort(byYear);
  else if (query.orden === "anio-desc") out.sort((a, b) => byYear(b, a));
  return out;
}

/** Iniciales para el índice A–Z de artistas (los extranjeros van aparte, como en PINCEL). */
export function artistIndex(artists: Artist[]) {
  const groups = new Map<string, Artist[]>();
  for (const a of artists) {
    const key = a.foreign ? "Extranjeros" : fold(a.sortName).charAt(0).toUpperCase();
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const letters = [...groups.keys()].filter((k) => k !== "Extranjeros").sort();
  return [...letters, ...(groups.has("Extranjeros") ? ["Extranjeros"] : [])].map((letter) => ({ letter, artists: groups.get(letter)! }));
}
