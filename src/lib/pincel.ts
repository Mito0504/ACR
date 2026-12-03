import routes from "../../data/pincel.json" with { type: "json" };
import type { CatalogData, Term } from "./types";

const artists: Record<string, string> = routes.artistas;
const artistAliases: Record<string, string> = routes.aliasArtistas;
const themeAliases: Record<string, string> = routes.aliasTematicas;
const words: Record<string, string> = routes.palabras;
const pages: Record<string, string> = routes.paginas;
const works: Record<string, { id: string; nodo: string }> = routes.obras;
const nodeWorks = new Map(Object.values(works).map((work) => [work.nodo, work.id]));
const techniques = new Map(routes.tecnicas.map((term) => [term.id, term.path]));
const themes = new Map(routes.tematicas.map((term) => [term.id, term.path]));

function lookup<T>(values: Record<string, T>, key: string) {
  return Object.hasOwn(values, key) ? values[key] : undefined;
}

export const pincelArtistSlug = (id: string) => lookup(artists, id) ?? id;
export const pincelArtistAlias = (id: string) => lookup(artistAliases, pincelArtistSlug(id)) ?? pincelArtistSlug(id);
export const pincelTechnique = (id: string) => techniques.get(id) ?? id;
export const pincelTheme = (id: string) => {
  const slug = themes.get(id) ?? id;
  return lookup(themeAliases, slug) ?? slug;
};
export const pincelWork = (path: string) => lookup(works, path)?.id;
export const pincelWorkNode = (id: string) => nodeWorks.get(id);
export const pincelPage = (id: string) => lookup(pages, id);

export function pincelTaxonomy(id: string) {
  if (techniques.has(id)) return `/tecnicas/${pincelTechnique(id)}`;
  if (themes.has(id)) return `/tematicas/${pincelTheme(id)}`;
  const word = lookup(words, id);
  if (word) return `/palabras-clave/${word}`;
  if (lookup(artists, id)) return `/artistas/${pincelArtistAlias(id)}`;
}

export function legacyArtistLetter(slug: string) {
  return /^[a-z]$/i.test(slug) ? slug.toUpperCase() : undefined;
}

export function completePincelTerms<T extends Pick<CatalogData, "techniques" | "themes">>(data: T): T {
  const allTechniques = new Map(data.techniques.map((term) => [term.slug, { ...term, children: term.children && [...term.children] }]));
  for (const { path, name } of routes.tecnicas) {
    const [parent, child] = path.split("/");
    if (!child) {
      if (!allTechniques.has(parent)) allTechniques.set(parent, { slug: parent, name, children: undefined });
      continue;
    }
    const group = allTechniques.get(parent);
    if (group && !group.children?.some((variant) => variant.slug === child)) (group.children ??= []).push({ slug: child, name });
  }
  const allThemes = new Map<string, Term>(data.themes.map((term) => [term.slug, term]));
  for (const { path, name } of routes.tematicas) {
    const slug = pincelTheme(path);
    if (!allThemes.has(slug)) allThemes.set(slug, { slug, name });
  }
  return { ...data, techniques: [...allTechniques.values()], themes: [...allThemes.values()] };
}
