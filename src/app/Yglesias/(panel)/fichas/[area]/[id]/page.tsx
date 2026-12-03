import Link from "next/link";
import { notFound } from "next/navigation";
import { FichaEditor } from "@/components/admin/FichaEditor";
import { artistHref, getCatalog, workHref } from "@/lib/catalog";
import { areas, edition } from "@/lib/ediciones";
import { editableRecord, fieldsFor } from "@/lib/fichas-editor";
import { guardarFicha } from "@/lib/guardar-ficha";
import { originalUrlPattern, photoIdPattern, photoUrls, publicViewPattern } from "@/lib/foto-rutas";
import { readArchivedPhoto } from "@/lib/archivo-fotos";
import { SITE } from "@/lib/site";
import type { Artist, Work } from "@/lib/types";

export default async function EditarFicha({ params, searchParams }: { params: Promise<{ area: string; id: string }>; searchParams: Promise<{ guardado?: string }> }) {
  const [{ area: candidate, id }, query, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  const area = areas.find((value) => value === candidate);
  if (!area) notFound();
  const [record, status] = await Promise.all([editableRecord(catalog, area, id), edition(area, id)]);
  if (!record) notFound();
  const title = "name" in record ? record.name : record.title;
  const link = area === "obra" ? workHref(record as Work) : area === "artista" ? artistHref(id) : area === "recorrido" ? `/recorridos/${id}` : undefined;
  const art = area === "obra" || area === "artista" ? (record as Work | Artist).image : undefined;
  let original = art?.original && originalUrlPattern.test(art.original) ? art.original : undefined;
  if (!original && art?.url && publicViewPattern.test(art.url)) {
    const hash = art.url.split("/")[3];
    const archive = photoIdPattern.test(hash) ? await readArchivedPhoto(hash) : null;
    if (archive) original = photoUrls(hash, archive.format).original;
  }
  return <>
    <p><Link href={`${SITE.panel}/fichas?tipo=${area}`} className="link">← Fichas y páginas</Link></p>
    <h1 className="mt-4 font-display text-3xl sm:text-4xl">{title}</h1>
    {query.guardado && <p className="mt-4 text-accent-ink" role="status">Edición guardada.</p>}
    <div className="mt-4 flex flex-wrap gap-2">
      {link && <Link href={link} className="btn">Ver ficha pública</Link>}
      {original && <a href={original} className="btn">Descargar original</a>}
    </div>
    <FichaEditor key={status?.current.id ?? "base"} fields={fieldsFor(area, id, record, catalog)} revision={status?.current.id ?? "base"}
      history={(status?.history ?? []).map(({ id, at, summary }) => ({ id, at, summary }))} action={guardarFicha.bind(null, area, id)} />
  </>;
}
