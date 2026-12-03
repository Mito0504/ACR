import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticle, getRevision, revisions } from "@/lib/articles";
import { getCatalog } from "@/lib/catalog";
import { deleteArticleAction } from "@/lib/admin-actions";
import { SITE } from "@/lib/site";
import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { pickerData } from "@/components/admin/picker-data";

export default async function Editar({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ revision?: string }> }) {
  const [{ slug }, sp, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  const article = await getArticle(slug);
  if (!article) notFound();
  const fromRevision = sp.revision ? await getRevision(slug, sp.revision) : null;
  const history = await revisions(slug);
  const shown = fromRevision ?? article;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl">Editar artículo</h1>
        <div className="flex gap-2">
          <Link href={`/revista/${slug}?vista=previa`} className="btn" target="_blank">Vista previa</Link>
          <form action={deleteArticleAction}>
            <input type="hidden" name="slug" value={slug} />
            <button className="btn btn-danger">Eliminar</button>
          </form>
        </div>
      </div>
      {fromRevision && <p className="mt-4 rounded-[2px] border border-rojo bg-paper-2 px-4 py-2 font-sans text-sm">Se cargó la versión del {sp.revision}. Guárdela para restaurarla.</p>}
      <ArticleEditor key={sp.revision ?? "actual"} {...pickerData(catalog)} existing={slug} initial={{ ...shown, status: article.status }} />
      <section className="mt-12 border-t border-rule pt-4">
        <h2 className="kicker text-muted">Historial ({history.length})</h2>
        <ul className="mt-3 grid gap-1 font-sans text-sm sm:grid-cols-2 lg:grid-cols-3">
          {history.map((r) => (
            <li key={r.key}><Link href={`${SITE.panel}/editar/${slug}?revision=${r.at}`} className="link tnum">{r.at.replace(/T(\d\d)-(\d\d)-(\d\d)-\d+Z/, " $1:$2:$3 UTC")}</Link></li>
          ))}
        </ul>
      </section>
    </>
  );
}
