import Link from "next/link";
import { SITE } from "@/lib/site";
import { NAV } from "@/lib/nav";
import { Paleta } from "./Paleta";
import { Wordmark } from "./Wordmark";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 bg-paper-2 no-print">
      <Paleta reveal />
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div>
          <Wordmark className="text-4xl text-ink" />
          <p className="mt-3 max-w-sm font-serif text-[0.98rem] leading-relaxed text-ink-2">{SITE.tagline}</p>
          <p className="mt-4 font-sans text-xs text-muted">
            Sitio hermano de{" "}
            <a href={SITE.sister.url} className="link">
              {SITE.sister.name}
            </a>
            , la historia de Costa Rica.
          </p>
        </div>
        <nav aria-label="Secciones">
          <p className="kicker mb-3 text-siena-ink">Recorrer</p>
          <ul className="space-y-1.5 font-sans text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-ink-2 hover:text-ink">{n.label}</Link>
              </li>
            ))}
            <li><Link href="/busqueda-avanzada" className="text-ink-2 hover:text-ink">Búsqueda avanzada</Link></li>
          </ul>
        </nav>
        <nav aria-label="Proyecto">
          <p className="kicker mb-3 text-siena-ink">El proyecto</p>
          <ul className="space-y-1.5 font-sans text-sm">
            <li><Link href="/recorridos" className="text-ink-2 hover:text-ink">Recorridos</Link></li>
            <li><Link href="/acerca-de-pincel" className="text-ink-2 hover:text-ink">Acerca de</Link></li>
            <li><Link href="/creditos" className="text-ink-2 hover:text-ink">Créditos</Link></li>
            <li><Link href="/contacto" className="text-ink-2 hover:text-ink">Contacto</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-rule">
        <p className="mx-auto max-w-[1280px] px-4 py-5 font-sans text-[0.72rem] text-muted md:px-6">
          © {year} {SITE.owner}. Textos bajo{" "}
          <a href={SITE.licenseUrl} className="underline underline-offset-2" rel="license">CC BY 4.0</a>. Las imágenes conservan la licencia y el crédito indicados en cada ficha.
        </p>
      </div>
    </footer>
  );
}
