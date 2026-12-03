import { slugify } from "./text.ts";
import { originalUrlPattern, publicViewPattern } from "./foto-rutas.ts";
import { completePincelTerms, pincelTheme } from "./pincel.ts";
import type { Artist, CatalogData, Term, Work } from "./types";

/**
 * Importación del catálogo desde FileMaker / PINCEL.
 *
 * Acepta JSON con el formato de data/catalogo.json (listas artists, works,
 * techniques, themes, recorridos) o CSV (separado por comas o punto y coma,
 * con encabezados). Columnas reconocidas, con los nombres de los campos de
 * PINCEL o sus equivalentes:
 *
 *   id · titulo · autor (uno o varios separados por «;») · tecnica
 *   («Pintura / Óleo») · detalle_tecnica · anio · medidas · tematica ·
 *   otros_datos · palabras_clave (separadas por « - » o «,») · imagen ·
 *   credito · licencia · coleccion · descripcion · pincel_id
 *
 * Los autores se escriben como en PINCEL («Amighetti, Francisco»); el sufijo
 * «(extranjero)» marca a los artistas nacidos fuera del país.
 */

export function parseCsv(text: string): Record<string, string>[] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.slice(0, clean.indexOf("\n") >>> 0);
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim())) rows.push(row);
  const [head, ...body] = rows;
  if (!head) return [];
  const keys = head.map((h) => slugify(h).replace(/-/g, "_"));
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const pick = (row: Record<string, string>, ...names: string[]) => {
  for (const n of names) if (row[n]) return row[n];
  return "";
};

/** «Amighetti, Francisco (extranjero)» → artista con slug al estilo de PINCEL. */
export function artistFromName(raw: string): Artist {
  const foreign = /\(extranjer[oa]\)/i.test(raw);
  const sortName = raw.replace(/\(extranjer[oa]\)/i, "").trim();
  const [last, first] = sortName.split(",").map((s) => s.trim());
  const name = first ? `${first} ${last}` : sortName;
  return { id: slugify(raw), name, sortName, ...(foreign ? { foreign: true } : {}) };
}

function findTerm(terms: Term[], label: string) {
  const s = slugify(label);
  return terms.find((t) => t.slug === s || slugify(t.name) === s);
}

export function rowsToCatalog(rows: Record<string, string>[], base: Pick<CatalogData, "techniques" | "themes">) {
  const artists = new Map<string, Artist>();
  const works: Work[] = [];
  const warnings: string[] = [];
  rows.forEach((row, i) => {
    const line = i + 2;
    const title = pick(row, "titulo", "title");
    if (!title) {
      warnings.push(`Fila ${line}: sin título; se omite.`);
      return;
    }
    const authors = pick(row, "autor", "autores", "artista", "artist")
      .split(/;|\s\/\s/)
      .map((a) => a.trim())
      .filter(Boolean)
      .map(artistFromName);
    if (!authors.length) warnings.push(`Fila ${line}: «${title}» no tiene autor.`);
    for (const a of authors) if (!artists.has(a.id)) artists.set(a.id, a);

    let technique: string | undefined;
    const tech = pick(row, "tecnica", "technique");
    if (tech) {
      const [familyLabel, childLabel] = tech.split("/").map((s) => s.trim());
      const family = findTerm(base.techniques, familyLabel);
      const child = family && childLabel ? findTerm(family.children ?? [], childLabel) : undefined;
      if (!family) warnings.push(`Fila ${line}: técnica desconocida «${tech}».`);
      else technique = child ? `${family.slug}/${child.slug}` : family.slug;
      if (family && childLabel && !child) warnings.push(`Fila ${line}: subtécnica desconocida «${childLabel}» en ${family.name}.`);
    }
    const themeLabel = pick(row, "tematica", "genero", "theme");
    const theme = themeLabel ? findTerm(base.themes, pincelTheme(slugify(themeLabel))) : undefined;
    if (themeLabel && !theme) warnings.push(`Fila ${line}: temática desconocida «${themeLabel}».`);

    const year = pick(row, "anio", "ano", "year") || "Sfch";
    const yearNum = Number(pick(row, "anio_numerico") || year.match(/\b(1[5-9]\d\d|20\d\d)\b/)?.[1]) || undefined;
    const keywords = pick(row, "palabras_clave", "keywords")
      .split(/\s-\s|,|;/)
      .map((k) => k.trim())
      .filter(Boolean);
    const image = pick(row, "imagen", "image");
    const pincelId = pick(row, "pincel_id", "id_pincel") || undefined;
    const id = pick(row, "id", "slug") || slugify(title);

    works.push({
      id,
      title,
      artists: authors.map((a) => a.id),
      technique,
      support: pick(row, "detalle_tecnica", "soporte") || undefined,
      year,
      yearNum,
      dimensions: pick(row, "medidas", "dimensiones") || undefined,
      theme: theme?.slug,
      keywords,
      notes: pick(row, "otros_datos", "notas") || undefined,
      collection: pick(row, "coleccion") || undefined,
      description: pick(row, "descripcion") || undefined,
      pincelId,
      image: image
        ? {
            url: image,
            alt: `${title}, de ${authors.map((a) => a.name).join(" y ")}`,
            credit: pick(row, "credito") || undefined,
            license: pick(row, "licencia") || undefined,
          }
        : undefined,
    });
  });
  return { data: { artists: [...artists.values()], works } as Partial<CatalogData>, warnings };
}

export interface ImportReport {
  artists: number;
  works: number;
  newWorks: number;
  errors: string[];
  warnings: string[];
}

/** Revisión previa: identificadores repetidos, autores sin ficha, rutas de imagen inseguras. */
export function validateImport(data: Partial<CatalogData>, existing: CatalogData, warnings: string[] = []): ImportReport {
  const errors: string[] = [];
  const artistIds = new Set([...existing.artists.map((a) => a.id), ...(data.artists ?? []).map((a) => a.id)]);
  const seen = new Set<string>();
  for (const w of data.works ?? []) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(w.id)) errors.push(`Identificador inválido: «${w.id}».`);
    if (seen.has(w.id)) errors.push(`Obra repetida en la importación: «${w.id}».`);
    seen.add(w.id);
    for (const a of w.artists ?? []) if (!artistIds.has(a)) errors.push(`«${w.title}» cita al artista «${a}», que no tiene ficha.`);
    if (w.image && !/^(https:\/\/|\/media\/)/.test(w.image.url) && !publicViewPattern.test(w.image.url)) {
      errors.push(`«${w.title}»: la imagen debe ser HTTPS, estar en /media/ o ser una vista del archivo fotográfico.`);
    }
    if (w.image?.original && !originalUrlPattern.test(w.image.original)) {
      errors.push(`«${w.title}»: la URL del original debe pertenecer al archivo fotográfico.`);
    }
  }
  const seenArtists = new Set<string>();
  for (const a of data.artists ?? []) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.id)) errors.push(`Identificador de artista inválido: «${a.id}».`);
    if (seenArtists.has(a.id)) errors.push(`Artista repetido: «${a.id}».`);
    seenArtists.add(a.id);
  }
  const existingWorks = new Set(existing.works.map((w) => w.id));
  return {
    artists: data.artists?.length ?? 0,
    works: data.works?.length ?? 0,
    newWorks: (data.works ?? []).filter((w) => !existingWorks.has(w.id)).length,
    errors: errors.slice(0, 200),
    warnings: warnings.slice(0, 200),
  };
}

/** Interpreta el archivo subido: JSON o CSV. */
export function parseImport(text: string, base: Pick<CatalogData, "techniques" | "themes">): { data: Partial<CatalogData>; warnings: string[] } {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    const json = JSON.parse(trimmed) as Partial<CatalogData>;
    return { data: json, warnings: [] };
  }
  return rowsToCatalog(parseCsv(text), completePincelTerms(base));
}

/** Une una importación nueva con la guardada antes (los identificadores nuevos reemplazan). */
export function mergeImports(previous: Partial<CatalogData> | null, next: Partial<CatalogData>): Partial<CatalogData> {
  const byId = <T extends { id: string }>(a: T[] = [], b: T[] = []) => {
    const map = new Map(a.map((x) => [x.id, x]));
    for (const x of b) map.set(x.id, { ...map.get(x.id), ...x });
    return [...map.values()];
  };
  return {
    artists: byId(previous?.artists, next.artists),
    works: byId(previous?.works, next.works),
    recorridos: byId(previous?.recorridos, next.recorridos),
    techniques: next.techniques?.length ? next.techniques : previous?.techniques,
    themes: next.themes?.length ? next.themes : previous?.themes,
  };
}
