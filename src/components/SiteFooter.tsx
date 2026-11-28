import Link from "next/link";
import { SITE } from "@/lib/site";
import { NAV } from "@/lib/nav";
import { Logotipo } from "./Logotipo";

/** Pie en bloque bermellón: el sello de la identidad, con el logotipo en blanco. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 bg-rojo text-white no-print">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-12 pt-16 md:grid-cols-[1.5fr_1fr_1fr] md:px-6">
        <div>
          <Logotipo className="h-14 w-auto text-white" rombo="#ffffff" />
          <p className="mt-5 max-w-sm font-serif text-[1.02rem] leading-relaxed text-white/90">{SITE.tagline}</p>
          <p className="mt-4 font-sans text-sm text-white/85">
            Sitio hermano de{" "}
            <a href={SITE.sister.url} className="underline underline-offset-2 hover:text-white">
              {SITE.sister.name}
            </a>
            , la historia de Costa Rica.
          </p>
        </div>
        <nav aria-label="Secciones">
          <p className="mb-3 font-sans text-sm font-bold text-white">Recorrer</p>
          <ul className="space-y-1.5 font-sans text-[0.95rem]">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-white/85 hover:text-white">{n.label}</Link>
              </li>
            ))}
            <li><Link href="/busqueda-avanzada" className="text-white/85 hover:text-white">Búsqueda avanzada</Link></li>
          </ul>
        </nav>
        <nav aria-label="Proyecto">
          <p className="mb-3 font-sans text-sm font-bold text-white">El proyecto</p>
          <ul className="space-y-1.5 font-sans text-[0.95rem]">
            <li><Link href="/recorridos" className="text-white/85 hover:text-white">Recorridos</Link></li>
            <li><Link href="/acerca-de-pincel" className="text-white/85 hover:text-white">Acerca de</Link></li>
            <li><Link href="/creditos" className="text-white/85 hover:text-white">Créditos</Link></li>
            <li><Link href="/contacto" className="text-white/85 hover:text-white">Contacto</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/25">
        <p className="mx-auto max-w-[1280px] px-4 py-5 font-sans text-[0.78rem] text-white/80 md:px-6">
          © {year} {SITE.owner}. Textos bajo{" "}
          <a href={SITE.licenseUrl} className="underline underline-offset-2" rel="license">CC BY 4.0</a>. Las imágenes conservan la licencia y el crédito indicados en cada ficha.
        </p>
      </div>
    </footer>
  );
}
