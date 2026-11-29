import type { Catalog } from "@/lib/catalog";
import type { Work } from "@/lib/types";
import { Pagination, Showing, pageOf, paginate } from "./Pagination";
import { WorkGrid } from "./WorkCard";

/** Resultado paginado de obras (resumen, cuadrícula y paginación). */
export function Results({ works, catalog, base, params, showAuthor = true }: { works: Work[]; catalog: Catalog; base: string; params: Record<string, string | string[] | undefined>; showAuthor?: boolean }) {
  const { pages, current, slice, from, to } = paginate(works, pageOf(params));
  return (
    <section className="mt-10" aria-label="Resultados">
      <div className="mb-6"><Showing total={works.length} from={from} to={to} /></div>
      <WorkGrid works={slice} catalog={catalog} showAuthor={showAuthor} priorityCount={5} />
      <Pagination pages={pages} current={current} base={base} params={params} />
    </section>
  );
}

type Field = "q" | "titulo" | "artista" | "tematica" | "tecnica" | "palabras" | "anios" | "orden";

/**
 * Formulario de búsqueda (GET, sin JavaScript). Cada página elige sus
 * campos; los valores actuales se conservan.
 */
export function SearchForm({ action, fields, values, catalog, submit = "Buscar" }: { action: string; fields: Field[]; values: Record<string, string | number | undefined>; catalog: Catalog; submit?: string }) {
  const has = (f: Field) => fields.includes(f);
  const v = (k: string) => (values[k] === undefined ? "" : String(values[k]));
  return (
    <form action={action} method="get" className="mt-8 grid gap-4 rounded-[2px] border border-rule bg-card p-5 sm:grid-cols-2 lg:grid-cols-4" data-reveal>
      {has("q") && (
        <label className="sm:col-span-2 lg:col-span-4">
          <span className="label">Buscar en todo</span>
          <input name="q" defaultValue={v("q")} className="field" placeholder="Título, artista, palabras clave, descripción…" />
        </label>
      )}
      {has("titulo") && (
        <label className={fields.length === 1 ? "sm:col-span-2 lg:col-span-3" : "sm:col-span-2"}>
          <span className="label">Título contiene</span>
          <input name="titulo" defaultValue={v("titulo")} className="field" placeholder="p. ej., paisaje" />
        </label>
      )}
      {has("artista") && (
        <label>
          <span className="label">Artista</span>
          <select name="artista" defaultValue={v("artista")} className="field">
            <option value="">Cualquiera</option>
            {catalog.artists.map((a) => <option key={a.id} value={a.id}>{a.sortName}</option>)}
          </select>
        </label>
      )}
      {has("tecnica") && (
        <label>
          <span className="label">Técnica</span>
          <select name="tecnica" defaultValue={v("tecnica")} className="field">
            <option value="">Cualquiera</option>
            {catalog.techniques.map((t) => (
              <optgroup key={t.slug} label={t.name}>
                <option value={t.path}>{t.name} (todas)</option>
                {t.children?.map((c) => <option key={c.path} value={c.path}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {has("tematica") && (
        <label>
          <span className="label">Temática</span>
          <select name="tematica" defaultValue={v("tematica")} className="field">
            <option value="">Cualquiera</option>
            {catalog.themes.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </label>
      )}
      {has("palabras") && (
        <label className="sm:col-span-2">
          <span className="label">Palabras clave, separadas por coma</span>
          <input name="palabras" defaultValue={v("palabras")} className="field" list="lista-palabras" placeholder="p. ej., café, ferrocarril" />
          <datalist id="lista-palabras">
            {catalog.keywords.map((k) => <option key={k.slug} value={k.name} />)}
          </datalist>
        </label>
      )}
      {has("anios") && (
        <fieldset className="flex items-end gap-2">
          <legend className="label">Año entre</legend>
          <input name="desde" defaultValue={v("desde")} inputMode="numeric" pattern="\d{3,4}" className="field tnum" aria-label="Desde el año" placeholder={String(catalog.yearRange?.[0] ?? "")} />
          <span className="pb-2 font-sans text-sm text-muted">y</span>
          <input name="hasta" defaultValue={v("hasta")} inputMode="numeric" pattern="\d{3,4}" className="field tnum" aria-label="Hasta el año" placeholder={String(catalog.yearRange?.[1] ?? "")} />
        </fieldset>
      )}
      {has("orden") && (
        <label>
          <span className="label">Orden</span>
          <select name="orden" defaultValue={v("orden") || "anio-asc"} className="field">
            <option value="anio-asc">Año, de antiguo a reciente</option>
            <option value="anio-desc">Año, de reciente a antiguo</option>
            <option value="titulo">Título</option>
          </select>
        </label>
      )}
      <div className="flex items-end gap-2">
        <button type="submit" className="btn btn-primary">{submit}</button>
        <a href={action} className="btn">Limpiar</a>
      </div>
    </form>
  );
}
