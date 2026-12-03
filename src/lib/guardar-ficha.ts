"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "./auth";
import { getCatalog, invalidateCatalog } from "./catalog";
import { edition, saveEdition, type Area, type Editable, type PageContent } from "./ediciones";
import { editableRecord, editorHref } from "./fichas-editor";
import { parseReferences } from "./articles";
import { originalUrlPattern, publicViewPattern } from "./foto-rutas";
import { saveEditorPhoto } from "./imagen-editor";
import { NAV } from "./nav";
import { SITE } from "./site";
import type { Artist, ImageRef, Recorrido, Term, Work } from "./types";

type State = { error?: string };
const get = (form: FormData, name: string, limit = 240) => String(form.get(name) ?? "").trim().slice(0, limit);
const number = (value: string) => /^\d{1,4}$/.test(value) ? Number(value) : undefined;
const url = (value: string) => !value || /^https?:\/\//i.test(value);

async function image(form: FormData, existing: ImageRef | undefined, label: string): Promise<ImageRef | undefined> {
  const alt = get(form, "alt") || label;
  const metadata = { alt, credit: get(form, "credito") || undefined, license: get(form, "licencia") || undefined,
    licenseUrl: get(form, "licenciaUrl", 1200) || undefined, source: get(form, "origen", 1200) || undefined };
  if (!url(metadata.licenseUrl ?? "") || !url(metadata.source ?? "")) throw new Error("Revise los enlaces de origen y licencia.");
  const upload = form.get("archivo");
  if (upload instanceof File && upload.size) return { ...await saveEditorPhoto(upload), ...metadata };
  const view = get(form, "imagen", 1200);
  if (!view) return undefined;
  if (!/^https:\/\//i.test(view) && !/^\/media\/[a-z0-9._-]+\.webp$/i.test(view) && !publicViewPattern.test(view)) throw new Error("Use una imagen HTTPS, una vista del catálogo o suba un archivo.");
  if (originalUrlPattern.test(view)) throw new Error("El original se guarda en el archivo privado.");
  return { ...(view === existing?.url ? existing : {}), url: view, ...metadata };
}

export async function guardarFicha(area: Area, id: string, _: State, form: FormData): Promise<State> {
  await requireAdmin();
  const catalog = await getCatalog();
  const before = await editableRecord(catalog, area, id);
  if (!before) return { error: "La ficha no existe." };
  const expected = get(form, "revision");
  const saved = await edition(area, id);
  if ((saved?.current.id ?? "base") !== expected) return { error: "La ficha cambió. Recargue para ver la versión más reciente." };
  try {
    let value: Editable;
    const restore = get(form, "accion") === "restaurar";
    if (restore) {
      const version = saved?.history.find((row) => row.id === get(form, "anterior"));
      if (!version) return { error: "Seleccione una versión del historial." };
      value = version.value;
    } else if (area === "artista") {
      const name = get(form, "nombre"), sortName = get(form, "orden");
      if (!name || !sortName) return { error: "Indique el nombre y el apellido de ordenación." };
      value = { ...(before as Artist), name, sortName, born: number(get(form, "nacimiento")), died: number(get(form, "muerte")),
        discipline: get(form, "disciplina") || undefined, foreign: form.has("extranjero"), bio: get(form, "biografia", 24_000) || undefined,
        image: await image(form, (before as Artist).image, `Retrato de ${name}`), sources: parseReferences(get(form, "fuentes", 12_000)) };
    } else if (area === "obra") {
      const title = get(form, "titulo"), technique = get(form, "tecnica"), theme = get(form, "tematica");
      const inputArtists = form.getAll("autores").map(String);
      const artists = [...new Set([...(before as Work).artists.filter((id) => inputArtists.includes(id)), ...inputArtists])];
      if (!title || !artists.length || artists.some((artist) => catalog.artist(artist)?.id !== artist)) return { error: "Indique el título y al menos un autor del catálogo." };
      if ((technique && catalog.technique(technique)?.node.path !== technique) || (theme && !catalog.theme(theme))) return { error: "Revise la técnica y la temática." };
      value = { ...(before as Work), title, artists, technique: technique || undefined, theme: theme || undefined,
        support: get(form, "soporte") || undefined, year: get(form, "anio") || undefined, yearNum: number(get(form, "anioNum")),
        dimensions: get(form, "medidas") || undefined, collection: get(form, "coleccion") || undefined,
        publicDomain: form.has("dominioPublico") || undefined,
        keywords: get(form, "palabras", 2200).split(",").map((word) => word.trim()).filter(Boolean),
        notes: get(form, "notas", 24_000) || undefined, description: get(form, "descripcion", 24_000) || undefined,
        image: await image(form, (before as Work).image, title), sources: parseReferences(get(form, "fuentes", 12_000)) };
    } else if (area === "recorrido") {
      const title = get(form, "titulo"), summary = get(form, "bajada", 1200);
      const works = [...new Set(get(form, "obras", 8000).split(/\r?\n/).map((work) => work.trim()).filter(Boolean))];
      const cover = get(form, "portada") || undefined;
      if (!title || !summary || !works.length) return { error: "Indique título, resumen y al menos una obra." };
      const missing = [...works, ...(cover ? [cover] : [])].filter((work) => !catalog.work(work));
      if (missing.length) return { error: `Obras sin ficha en el catálogo: ${missing.join(", ")}.` };
      value = { ...(before as Recorrido), title, summary, works, cover, text: get(form, "contenido", 24_000).split(/\r?\n\s*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean) };
    } else if (area === "pagina") {
      const title = get(form, "titulo");
      if (id === "navegacion") {
        const labels = NAV.map((_, index) => get(form, `menu${index}`, 48));
        if (labels.some((label) => !label)) return { error: "Todas las opciones del menú necesitan nombre." };
        value = { ...(before as PageContent), labels };
      } else {
        if (!title) return { error: "Indique el título." };
        value = { title, body: get(form, "contenido", 40_000), ...(id === "pie" ? { links: parseReferences(get(form, "enlaces", 9_000)) } : {}) };
      }
    } else {
      const name = get(form, "nombre");
      if (!name) return { error: "Indique el nombre de la categoría." };
      value = { ...(before as Term), name };
    }
    await saveEdition(area, id, expected, value, before, restore ? "Restauración" : get(form, "resumen", 160) || "Edición de ficha");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo guardar la edición." };
  }
  invalidateCatalog();
  revalidatePath("/", "layout");
  redirect(`${SITE.panel}${editorHref(area, id)}?guardado=1`);
}
