import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/lib/admin-actions";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const links = [
    { href: SITE.panel, label: "Artículos" },
    { href: `${SITE.panel}/crear`, label: "Escribir" },
    { href: `${SITE.panel}/portada`, label: "Portada" },
    { href: `${SITE.panel}/catalogo`, label: "Catálogo" },
    { href: `${SITE.panel}/fichas`, label: "Editar fichas" },
    { href: `${SITE.panel}/mensajes`, label: "Mensajes" },
  ];
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <nav aria-label="Panel" className="flex flex-wrap gap-2">
          {links.map((l) => <Link key={l.href} href={l.href} className="chip">{l.label}</Link>)}
        </nav>
        <form action={logout}><button className="btn">Cerrar sesión</button></form>
      </div>
      {children}
    </>
  );
}
