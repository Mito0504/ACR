import type { Catalog } from "@/lib/catalog";

/** Datos mínimos del catálogo para los selectores del editor (en el cliente). */
export function pickerData(catalog: Catalog) {
  return {
    works: catalog.works.map((w) => ({ id: w.id, label: `${w.title} — ${w.artists.map((a) => catalog.artist(a)?.name ?? a).join(" y ")}${w.year ? ` (${w.year})` : ""}` })),
    artists: catalog.artists.map((a) => ({ id: a.id, label: a.sortName })),
  };
}
