import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { pageDefaults } from "@/lib/contenido-sitio";
import { areas, type Area } from "@/lib/ediciones";
import { editorHref } from "@/lib/fichas-editor";
import { SITE } from "@/lib/site";
import { fold } from "@/lib/text";
import { Pagination, pageOf, paginate } from "@/components/Pagination";

const labels: Record<Area, string> = { artista: "Artistas", obra: "Obras", tecnica: "Técnicas", tematica: "Temáticas", recorrido: "Recorridos", pagina: "Textos y navegación" };
type Search = Record<string, string | string[] | undefined>;

export default async function Fichas({ searchParams }: { searchParams: Promise<Search> }) {
  const [catalog, params] = await Promise.all([getCatalog(), searchParams]);
  const area = areas.find((value) => value === params.tipo) ?? "artista";
  const pages = Object.entries(pageDefaults).map(([id, page]) => ({ id, title: page.title }));
  const rows = {
    artista: catalog.artists.map((artist) => ({ id: artist.id, title: artist.sortName })),
    obra: catalog.works.map((work) => ({ id: work.id, title: work.title })),
    tecnica: catalog.techniques.flatMap((term) => [{ id: term.path, title: term.name }, ...(term.children ?? []).map((child) => ({ id: child.path, title: `${term.name} / ${child.name}` }))]),
    recorrido: catalog.recorridos.map(({ id, title }) => ({ id, title })),
    tematica: catalog.themes.map((term) => ({ id: term.slug, title: term.name })), pagina: pages,
  }[area];
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const found = rows.filter((row) => fold(`${row.title} ${row.id}`).includes(fold(query)));
  const results = paginate(found, pageOf(params), 30);
  const route = `${SITE.panel}/fichas`;
  return <>
    <h1 className="font-display text-4xl">Editar fichas y páginas</h1>
    <nav aria-label="Contenido editable" className="mt-5 flex flex-wrap gap-2">{areas.map((name) => <Link key={name} href={`${route}?tipo=${name}`} className="chip" data-active={area === name}>{labels[name]}</Link>)}</nav>
    <form method="get" action={route} className="mt-5 flex max-w-xl gap-2" role="search">
      <input type="hidden" name="tipo" value={area} /><input name="q" type="search" className="field min-w-0" aria-label="Buscar fichas" defaultValue={query} /><button className="btn">Buscar</button>
    </form>
    <p className="mt-5 text-sm text-muted">{found.length} resultados</p>
    <ul className="mt-3 max-w-4xl divide-y divide-rule">{results.slice.map((row) => <li key={row.id} className="py-3"><Link href={`${SITE.panel}${editorHref(area, row.id)}`} className="link font-serif">{row.title}</Link></li>)}</ul>
    <Pagination current={results.current} pages={results.pages} params={{ tipo: area, q: query }} base={route} />
  </>;
}
