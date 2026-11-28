/** Identificador de URL sin tildes ni signos. */
export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Texto comparable para búsquedas: sin tildes ni mayúsculas. */
export function fold(value: string) {
  return value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function plural(n: number, one: string, many: string) {
  return `${n.toLocaleString("es-CR")} ${n === 1 ? one : many}`;
}

const DATE = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Costa_Rica" });
export const formatDate = (iso: string) => DATE.format(new Date(iso));
