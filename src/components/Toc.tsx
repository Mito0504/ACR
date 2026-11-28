"use client";

import { ChevronDown, List } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { TocEntry } from "@/lib/types";

/** Tabla de contenidos generada a partir de los encabezados H2/H3. */
export function Toc({ entries, variant, enumerate = true }: { entries: TocEntry[]; variant: "sidebar" | "inline"; enumerate?: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  // Numeración de secciones (solo H2) calculada una vez por artículo.
  const numbered = useMemo(() => {
    let n = 0;
    return entries.map((e) => ({ ...e, n: e.depth === 2 ? ++n : 0 }));
  }, [entries]);
  const sectionCount = enumerate ? numbered.reduce((max, e) => Math.max(max, e.n), 0) : numbered.length;

  useEffect(() => {
    const headings = entries
      .map((e) => document.getElementById(e.id))
      .filter((h): h is HTMLElement => !!h);
    const observer = new IntersectionObserver(
      (items) => {
        const visible = items.filter((i) => i.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [entries]);

  if (entries.length === 0) return null;

  const list = (
    <ol className="space-y-0.5 font-sans text-[0.8rem] leading-snug">
      {numbered.map((e) => {
        return (
          <li key={e.id} className={enumerate && e.depth === 3 ? "pl-4" : ""} style={!enumerate && e.depth > 2 ? { paddingLeft: `${Math.min(e.depth - 2, 3) * 0.7}rem` } : undefined}>
            <a
              href={`#${e.id}`}
              onClick={() => setOpen(false)}
              data-active={active === e.id}
              aria-current={active === e.id ? "location" : undefined}
              className="group flex gap-2 border-l-2 border-transparent py-1 pl-3 text-ink-2 transition-colors hover:text-ink data-[active=true]:border-siena data-[active=true]:text-ink"
            >
              {enumerate && e.depth === 2 && <span className="tabular-nums text-muted">{e.n}</span>}
              <span>{e.text}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  if (variant === "sidebar") {
    return (
      <nav aria-label="Contenido" className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
        <p className="kicker mb-3 flex items-center gap-2 text-muted">
          <List size={13} /> Contenido
        </p>
        <a href="#top" className="mb-1 block py-1 pl-3 font-sans text-[0.8rem] text-ink-2 hover:text-ink">
          (Inicio)
        </a>
        {list}
      </nav>
    );
  }

  return (
    <nav aria-label="Contenido" className="mb-8 border border-rule bg-paper-2 xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full min-w-0 items-center justify-between gap-2 px-4 py-3 font-sans text-sm font-semibold"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <List size={15} /> Contenido
          <span className="font-normal text-muted">({sectionCount} {enumerate ? "secciones" : "entradas"})</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-rule px-2 py-3">{list}</div>}
    </nav>
  );
}
