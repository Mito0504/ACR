"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { Logotipo } from "./Logotipo";


type Panel = "menu" | "search" | null;

/**
 * Cabecera fija, con la misma lógica que la de historia.cr: gana sombra al
 * desplazarse (CSS, animation-timeline), un panel desplegable para la
 * búsqueda y otro para el menú en pantallas estrechas. Se cierra con Escape,
 * al pulsar fuera y al navegar.
 */
export function Masthead({ nav }: { nav: { href: string; label: string; match: string[] }[] }) {
  const pathname = usePathname();
  const [panel, setPanel] = useState<Panel>(null);
  const root = useRef<HTMLElement>(null);

  useEffect(() => setPanel(null), [pathname]);
  useEffect(() => {
    if (!panel) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    const click = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setPanel(null);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", click);
    };
  }, [panel]);

  const active = (match: string[]) => match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
  const toggle = (p: Exclude<Panel, null>) => setPanel((current) => (current === p ? null : p));

  return (
    <header ref={root} className="masthead sticky top-0 z-40 border-b border-rule bg-paper/92 backdrop-blur-md no-print">
      <div className="mx-auto flex h-16 max-w-[1280px] sm:h-[72px] items-center gap-6 px-4 md:px-6">
        <Link href="/" className="shrink-0 text-ink" aria-label="arte.cr, inicio">
          <Logotipo subtitulo="sm" className="text-ink" />
        </Link>
        <nav aria-label="Principal" className="hidden min-w-0 flex-1 lg:block">
          <ul className="flex items-center gap-5 font-sans text-[0.84rem]">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active(item.match) ? "page" : undefined}
                  className="relative py-1 text-ink-2 transition-colors hover:text-ink aria-[current=page]:text-ink after:absolute after:inset-x-0 after:-bottom-[3px] after:h-[2px] after:origin-left after:scale-x-0 after:bg-rojo after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggle("search")}
            aria-expanded={panel === "search"}
            aria-controls="panel-busqueda"
            aria-label={panel === "search" ? "Cerrar búsqueda" : "Buscar"}
            className="inline-flex h-9 items-center gap-2 rounded-[2px] px-3 font-sans text-[0.84rem] text-ink-2 hover:bg-paper-2 hover:text-ink"
          >
            {panel === "search" ? <X size={16} aria-hidden /> : <Search size={16} aria-hidden />}
            <span className="hidden sm:inline">Buscar</span>
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => toggle("menu")}
            aria-expanded={panel === "menu"}
            aria-controls="panel-menu"
            aria-label={panel === "menu" ? "Cerrar menú" : "Abrir menú"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] text-ink-2 hover:bg-paper-2 hover:text-ink lg:hidden"
          >
            {panel === "menu" ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>
      </div>

      <div id="panel-busqueda" className="masthead-dropdown border-rule" data-open={panel === "search" ? "" : undefined} hidden={panel !== "search"}>
        <div>
          <form role="search" action="/busqueda-avanzada" method="get" className="mx-auto flex max-w-[1280px] items-center gap-3 px-4 py-5 md:px-6">
            <Search size={18} className="shrink-0 text-muted" aria-hidden />
            <input
              key={String(panel === "search")}
              autoFocus
              name="q"
              placeholder="Título, artista, palabra clave…"
              aria-label="Buscar en la pinacoteca"
              className="min-w-0 flex-1 border-0 border-b-2 border-rule bg-transparent py-1.5 font-display text-2xl text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button type="submit" className="btn btn-primary shrink-0">Buscar</button>
          </form>
          <p className="mx-auto max-w-[1280px] px-4 pb-4 font-sans text-xs text-muted md:px-6">
            ¿Más precisión? Use la <Link href="/busqueda-avanzada" className="link">búsqueda avanzada</Link> por artista, técnica, temática y años.
          </p>
        </div>
      </div>

      <div id="panel-menu" className="masthead-dropdown lg:hidden" data-open={panel === "menu" ? "" : undefined} hidden={panel !== "menu"}>
        <div>
          <nav aria-label="Menú" className="mx-auto max-w-[1280px] px-4 pb-6 pt-2 md:px-6">
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {[...nav, { href: "/busqueda-avanzada", label: "Búsqueda avanzada", match: ["/busqueda-avanzada"] }].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active(item.match) ? "page" : undefined}
                    className="flex items-baseline justify-between border-b border-rule py-3 font-display text-2xl text-ink aria-[current=page]:text-rojo"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
