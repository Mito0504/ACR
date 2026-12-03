import { randomUUID } from "node:crypto";
import { changeJson, getJson } from "./storage";
import type { Artist, CatalogData, Recorrido, Source, Term, Work } from "./types";

export type Area = "artista" | "obra" | "tecnica" | "tematica" | "recorrido" | "pagina";
export const areas: Area[] = ["artista", "obra", "tecnica", "tematica", "recorrido", "pagina"];

export interface PageContent {
  title: string;
  body: string;
  links?: Source[];
  labels?: string[];
}

export type Editable = Artist | Work | Recorrido | Term | PageContent;
export interface Version { id: string; at: string; summary: string; value: Editable }
interface Edition { current: Version; history: Version[] }
type Editions = Record<string, Edition>;
const KEY = "catalogo/ediciones.json";
const lookup = (data: Editions, area: Area, id: string) => data[`${area}/${id}`];
let cached: { until: number; data: Promise<Editions> } | null = null;

export async function editions() {
  if (cached && cached.until > Date.now()) return cached.data;
  const old = cached?.data;
  const data = getJson<Editions>(KEY).then((value) => value ?? {}).catch((error) => {
    console.error("No se pudieron leer las ediciones", error);
    return old ?? {};
  });
  cached = { until: Date.now() + 60_000, data };
  return data;
}

export async function edition(area: Area, id: string) {
  return lookup(await editions(), area, id);
}

export async function saveEdition(area: Area, id: string, expected: string, value: Editable, before: Editable, summary: string) {
  const current: Version = { id: randomUUID(), at: new Date().toISOString(), summary, value };
  await changeJson<Editions>(KEY, (data) => {
    const entries = data ?? {};
    const previous = lookup(entries, area, id);
    if ((previous?.current.id ?? "base") !== expected) throw new Error("La ficha cambió desde que la abrió. Abra la versión actual para continuar.");
    const original = { id: "base", at: "", summary: "Ficha de origen", value: before };
    return { ...entries, [`${area}/${id}`]: { current, history: [previous?.current ?? original, ...(previous?.history ?? [])] } };
  });
  cached = null;
  return current;
}

export function applyEditions(data: CatalogData, changes: Editions): CatalogData {
  const value = <T extends Editable>(area: Area, id: string, before: T): T => (lookup(changes, area, id)?.current.value as T | undefined) ?? before;
  return {
    ...data,
    artists: data.artists.map((artist) => value("artista", artist.id, artist)),
    works: data.works.map((work) => value("obra", work.id, work)),
    techniques: data.techniques.map((item) => ({ ...value("tecnica", item.slug, item),
      children: item.children?.map((child) => value("tecnica", `${item.slug}/${child.slug}`, child)) })),
    themes: data.themes.map((item) => value("tematica", item.slug, item)),
    recorridos: data.recorridos.map((item) => value("recorrido", item.id, item)),
  };
}
