import { getJson, putJson, storage } from "./storage";
import { slugify } from "./text";
import type { Article, ArticleStatus, Source } from "./types";

/**
 * Revista: artículos sobre obras y artistas, guardados como JSON en el
 * almacenamiento (articulos/{slug}.json). Cada guardado deja una revisión en
 * revisiones/{slug}/{fecha}.json; el enlace permanente no cambia al editar.
 */
const key = (slug: string) => `articulos/${slug}.json`;
const revKey = (slug: string, at: string) => `revisiones/${slug}/${at.replace(/[:.]/g, "-")}.json`;

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

let cache: { at: number; list: Article[] } | null = null;
const TTL = 30_000;

export async function allArticles(): Promise<Article[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.list;
  const keys = await storage().list("articulos/");
  const list = (await Promise.all(keys.filter((k) => k.endsWith(".json")).map((k) => getJson<Article>(k)))).filter((a): a is Article => !!a);
  list.sort((a, b) => (b.published ?? b.updated).localeCompare(a.published ?? a.updated));
  cache = { at: Date.now(), list };
  return list;
}

export async function publishedArticles() {
  return (await allArticles()).filter((a) => a.status === "publicado");
}

export async function getArticle(slug: string): Promise<Article | null> {
  if (!SLUG_RE.test(slug)) return null;
  return getJson<Article>(key(slug));
}

export async function articlesAbout(opts: { work?: string; artist?: string }) {
  return (await publishedArticles()).filter(
    (a) => (opts.work && a.works.includes(opts.work)) || (opts.artist && a.artists.includes(opts.artist)),
  );
}

export interface ArticleInput {
  slug?: string;
  title: string;
  summary: string;
  body: string;
  works: string[];
  artists: string[];
  cover?: string;
  kicker?: string;
  author?: string;
  references: Source[];
  status: ArticleStatus;
}

export function parseReferences(text: string): Source[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, url] = line.split("|").map((p) => p.trim());
      return { label: label || url, url: url && /^https?:\/\//.test(url) ? url : "" };
    })
    .filter((r) => r.label);
}

export async function saveArticle(input: ArticleInput, existingSlug?: string): Promise<Article> {
  const now = new Date().toISOString();
  const previous = existingSlug ? await getArticle(existingSlug) : null;
  const slug = previous?.slug ?? (input.slug && SLUG_RE.test(input.slug) ? input.slug : slugify(input.title));
  if (!slug) throw new Error("El artículo necesita un título.");
  if (!previous && (await getArticle(slug))) throw new Error(`Ya existe un artículo con la dirección «${slug}».`);
  const article: Article = {
    slug,
    title: input.title.trim(),
    summary: input.summary.trim(),
    body: input.body,
    works: input.works,
    artists: input.artists,
    cover: input.cover || undefined,
    kicker: input.kicker?.trim() || undefined,
    author: input.author?.trim() || previous?.author || "Redacción de arte.cr",
    references: input.references,
    status: input.status,
    created: previous?.created ?? now,
    updated: now,
    published: input.status === "publicado" ? (previous?.published ?? now) : previous?.published,
  };
  await putJson(key(slug), article);
  await putJson(revKey(slug, now), article);
  cache = null;
  return article;
}

export async function deleteArticle(slug: string) {
  if (!SLUG_RE.test(slug)) return false;
  cache = null;
  return storage().delete(key(slug));
}

export async function revisions(slug: string) {
  if (!SLUG_RE.test(slug)) return [];
  const keys = await storage().list(`revisiones/${slug}/`);
  return keys.reverse().map((k) => ({ key: k, at: k.split("/").pop()!.replace(".json", "") }));
}

export async function getRevision(slug: string, at: string) {
  if (!SLUG_RE.test(slug) || !/^[0-9TZ-]+$/.test(at)) return null;
  return getJson<Article>(`revisiones/${slug}/${at}.json`);
}

export function invalidateArticles() {
  cache = null;
}
