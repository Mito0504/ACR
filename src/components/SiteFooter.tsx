import Link from "next/link";
import { SITE } from "@/lib/site";
import type { PageContent } from "@/lib/ediciones";
import { friends } from "@/lib/contenido-sitio";
import { Logotipo } from "./Logotipo";
import { EditarEnSitio } from "./EditarEnSitio";

/** Pie en el azul noche de PINCEL, con el logotipo en blanco: el ícono conserva su azul y su rojo. */
export function SiteFooter({ nav, content }: { nav: { href: string; label: string }[]; content?: PageContent }) {
  const year = new Date().getFullYear();
  const links = content?.links ?? friends;
  return (
    <footer className="mt-24 bg-noche text-white no-print">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-12 pt-16 md:grid-cols-[1.5fr_1fr_1fr] md:px-6">
        <div>
          <Logotipo tamano="grande" className="text-white" />
          <p className="mt-5 max-w-sm font-serif text-[1.02rem] leading-relaxed text-white">{content?.body ?? SITE.tagline}</p>
          <p className="mt-4 font-sans text-sm text-white">
            Sitio hermano de{" "}
            <a href={SITE.sister.url} className="underline underline-offset-2">
              {SITE.sister.name}
            </a>
            , la historia de Costa Rica.
          </p>
        </div>
        <nav aria-label="Secciones">
          <p className="mb-3 font-sans text-sm font-bold text-white">Recorrer</p>
          <ul className="space-y-1.5 font-sans text-[0.95rem]">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-white hover:underline underline-offset-4">{n.label}</Link>
              </li>
            ))}
            <li><Link href="/busqueda-avanzada" className="text-white hover:underline underline-offset-4">Búsqueda avanzada</Link></li>
          </ul>
        </nav>
        <nav aria-label="Proyecto">
          <p className="mb-3 font-sans text-sm font-bold text-white">El proyecto</p>
          <ul className="space-y-1.5 font-sans text-[0.95rem]">
            <li><Link href="/recorridos" className="text-white hover:underline underline-offset-4">Recorridos</Link></li>
            <li><Link href="/acerca-de-pincel" className="text-white hover:underline underline-offset-4">Acerca de</Link></li>
            <li><Link href="/creditos" className="text-white hover:underline underline-offset-4">Créditos</Link></li>
            <li><Link href="/contacto" className="text-white hover:underline underline-offset-4">Contacto</Link></li>
            {links.length > 0 && <li><details><summary className="cursor-pointer hover:underline underline-offset-4">Páginas amigas</summary>
              <ul className="mt-2 space-y-1.5 pl-4">
                {links.map(({ label, url }) => <li key={url}><a href={url} className="hover:underline underline-offset-4">{label}</a></li>)}
              </ul>
            </details></li>}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/25">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6"><EditarEnSitio to="/fichas/pagina/pie" label="Editar pie" /></div>
        <p className="mx-auto max-w-[1280px] px-4 py-5 font-sans text-[0.85rem] text-white md:px-6">
          © {year} {content?.title ?? SITE.owner}. Textos bajo{" "}
          <a href={SITE.licenseUrl} className="underline underline-offset-2" rel="license">CC BY 4.0</a>. Las imágenes conservan la licencia y el crédito indicados en cada ficha.
        </p>
      </div>
    </footer>
  );
}
