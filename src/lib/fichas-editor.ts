import type { Catalog } from "./catalog";
import { sitePage } from "./contenido-sitio";
import type { Area, Editable, PageContent } from "./ediciones";
import type { Artist, ImageRef, Recorrido, Term, Work } from "./types";

type Option = { label: string; value: string };
export interface EditField {
  name: string;
  label: string;
  value: string | string[];
  type?: "textarea" | "url" | "checkbox" | "number" | "file";
  options?: Option[];
  multiple?: boolean;
  required?: boolean;
}

export function editorHref(area: Area, id: string) {
  return `/fichas/${area}/${encodeURIComponent(id)}`;
}

export async function editableRecord(catalog: Catalog, area: Area, id: string): Promise<Editable | undefined> {
  if (area === "pagina") return sitePage(id);
  if (area === "artista") return catalog.artists.find((item) => item.id === id);
  if (area === "obra") return catalog.work(id);
  if (area === "recorrido") return catalog.recorridos.find((item) => item.id === id);
  if (area === "tecnica") {
    const found = catalog.technique(id);
    if (found?.node.path !== id) return undefined;
    return { slug: found.node.slug, name: found.node.name };
  }
  const theme = catalog.theme(id);
  return theme ? { slug: theme.slug, name: theme.name } : undefined;
}

const asText = (value: string | number | undefined) => String(value ?? "");
const text = (name: string, label: string, value?: string | number, type?: EditField["type"], required?: boolean): EditField =>
  ({ name, label, value: asText(value), type, required });
const sources = (value: Artist | Work) => text("fuentes", "Fuentes · título | URL, una por línea", value.sources?.map((s) => `${s.label} | ${s.url}`).join("\n"), "textarea");
const picture = (image: ImageRef | undefined, label: string) => [
  text("archivo", `Subir ${label}`, "", "file"), text("imagen", `URL de ${label}`, image?.url),
  text("alt", "Texto alternativo", image?.alt), text("credito", "Crédito de la imagen", image?.credit),
  text("licencia", "Licencia de la imagen", image?.license), text("licenciaUrl", "Enlace de la licencia", image?.licenseUrl, "url"),
  text("origen", "Fuente de la imagen", image?.source, "url"),
];

export function fieldsFor(area: Area, id: string, record: Editable, catalog: Catalog): EditField[] {
  if (area === "artista") {
    const artist = record as Artist;
    return [text("nombre", "Nombre", artist.name, undefined, true), text("orden", "Apellido, nombre", artist.sortName, undefined, true),
      text("nacimiento", "Año de nacimiento", artist.born, "number"), text("muerte", "Año de fallecimiento", artist.died, "number"),
      text("disciplina", "Disciplina", artist.discipline), text("extranjero", "Artista extranjero", artist.foreign ? "1" : "", "checkbox"),
      text("biografia", "Biografía", artist.bio, "textarea"), ...picture(artist.image, "retrato"), sources(artist)];
  }
  if (area === "obra") {
    const work = record as Work;
    return [text("titulo", "Título", work.title, undefined, true),
      { name: "autores", label: "Autores", value: work.artists, options: catalog.artists.map((artist) => ({ label: artist.sortName, value: artist.id })), multiple: true, required: true },
      { ...text("tecnica", "Técnica", work.technique), options: catalog.techniques.flatMap((term) => [{ label: term.name, value: term.path }, ...(term.children ?? []).map((child) => ({ label: `${term.name} / ${child.name}`, value: child.path }))]) },
      { ...text("tematica", "Temática", work.theme), options: catalog.themes.map((term) => ({ label: term.name, value: term.slug })) },
      text("soporte", "Detalle técnico o soporte", work.support), text("anio", "Fecha como se muestra", work.year),
      text("anioNum", "Año numérico de la cronología", work.yearNum, "number"), text("medidas", "Medidas", work.dimensions),
      text("coleccion", "Colección", work.collection), text("palabras", "Palabras clave, separadas por coma", work.keywords?.join(", ")),
      text("dominioPublico", "Obra en dominio público", work.publicDomain ? "1" : "", "checkbox"),
      text("descripcion", "Descripción", work.description, "textarea"), text("notas", "Otros datos", work.notes, "textarea"),
      ...picture(work.image, "imagen"), sources(work)];
  }
  if (area === "pagina") {
    const page = record as PageContent;
    if (id === "navegacion") return (page.labels ?? []).map((label, index) => text(`menu${index}`, `Etiqueta ${index + 1}`, label, undefined, true));
    return [text("titulo", id === "pie" ? "Firma del pie" : "Título", page.title, undefined, true),
      text("contenido", id === "pie" ? "Descripción del pie" : "Texto en Markdown", page.body, "textarea"),
      ...(id === "pie" ? [text("enlaces", "Páginas amigas · título | URL, una por línea", page.links?.map((link) => `${link.label} | ${link.url}`).join("\n"), "textarea")] : [])];
  }
  if (area === "recorrido") {
    const route = record as Recorrido;
    return [text("titulo", "Título", route.title, undefined, true), text("bajada", "Resumen", route.summary, "textarea", true),
      text("contenido", "Texto, con una línea en blanco entre párrafos", route.text.join("\n\n"), "textarea"),
      text("obras", "Identificadores de las obras, uno por línea en orden de lectura", route.works.join("\n"), "textarea", true),
      text("portada", "Identificador de la obra de portada", route.cover)];
  }
  return [text("nombre", "Nombre", (record as Term).name, undefined, true)];
}
