import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PAGE_SIZE } from "@/lib/site";

/** Página actual a partir de ?page= (base 0, como Drupal/PINCEL). */
export function pageOf(sp: Record<string, string | string[] | undefined>) {
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : 0;
}

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages - 1);
  return { pages, current, slice: items.slice(current * pageSize, (current + 1) * pageSize), from: current * pageSize + 1, to: Math.min(items.length, (current + 1) * pageSize) };
}

/** Texto de resumen: «Mostrando de 1 a 60 de un total de 550 obras». */
export function Showing({ total, from, to }: { total: number; from: number; to: number }) {
  if (!total) return null;
  return (
    <p className="font-sans text-[0.8rem] text-muted tnum">
      Mostrando de {from.toLocaleString("es-CR")} a {to.toLocaleString("es-CR")} de un total de{" "}
      <strong className="font-semibold text-ink">{total.toLocaleString("es-CR")}</strong> {total === 1 ? "obra" : "obras"}.
    </p>
  );
}

export function Pagination({ pages, current, base, params }: { pages: number; current: number; base: string; params: Record<string, string | string[] | undefined> }) {
  if (pages <= 1) return null;
  const href = (page: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (k === "page" || v === undefined) continue;
      for (const value of Array.isArray(v) ? v : [v]) if (value) qs.append(k, value);
    }
    if (page > 0) qs.set("page", String(page));
    const s = qs.toString();
    return s ? `${base}?${s}` : base;
  };
  const near = new Set([0, pages - 1, current - 1, current, current + 1].filter((p) => p >= 0 && p < pages));
  const list = [...near].sort((a, b) => a - b);
  return (
    <nav aria-label="Paginación" className="mt-14 flex flex-wrap items-center justify-center gap-1.5 font-sans text-sm">
      {current > 0 && (
        <Link href={href(current - 1)} className="btn" rel="prev">
          <ChevronLeft size={15} aria-hidden /> Anterior
        </Link>
      )}
      {list.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - list[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <Link
            href={href(p)}
            aria-current={p === current ? "page" : undefined}
            className="inline-flex h-9 min-w-9 items-center justify-center rounded-[2px] px-2 tnum text-ink-2 hover:bg-paper-2 aria-[current=page]:bg-ink aria-[current=page]:text-paper"
          >
            {p + 1}
          </Link>
        </span>
      ))}
      {current < pages - 1 && (
        <Link href={href(current + 1)} className="btn" rel="next">
          Siguiente <ChevronRight size={15} aria-hidden />
        </Link>
      )}
    </nav>
  );
}
