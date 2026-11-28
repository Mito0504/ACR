import Link from "next/link";
import { allArticles } from "@/lib/articles";
import { getCatalog } from "@/lib/catalog";
import { SITE } from "@/lib/site";
import { formatDate } from "@/lib/text";

export default async function Panel() {
  const [articles, catalog] = await Promise.all([allArticles(), getCatalog()]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl">Artículos</h1>
        <Link href={`${SITE.panel}/crear`} className="btn btn-primary">Escribir un artículo</Link>
      </div>
      <table className="mt-6 w-full font-sans text-sm">
        <thead className="border-b border-rule-strong text-left text-xs uppercase tracking-wider text-muted">
          <tr><th className="py-2">Título</th><th>Sobre</th><th>Estado</th><th>Actualizado</th></tr>
        </thead>
        <tbody>
          {articles.map((a) => (
            <tr key={a.slug} className="border-b border-rule">
              <td className="py-3 pr-4"><Link href={`${SITE.panel}/editar/${a.slug}`} className="font-display text-lg text-ink hover:text-accent-ink">{a.title}</Link></td>
              <td className="pr-4 text-ink-2">{[...a.works.map((w) => catalog.work(w)?.title), ...a.artists.map((x) => catalog.artist(x)?.name)].filter(Boolean).join(", ")}</td>
              <td className="pr-4"><span className={a.status === "publicado" ? "text-accent-ink" : "text-siena-ink"}>{a.status}</span></td>
              <td className="tnum text-muted">{formatDate(a.updated)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!articles.length && <p className="mt-8 font-serif text-ink-2">Todavía no hay artículos.</p>}
    </>
  );
}
