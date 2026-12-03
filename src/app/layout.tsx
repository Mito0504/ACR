import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Masthead } from "@/components/Masthead";
import { SiteFooter } from "@/components/SiteFooter";
import { Motion } from "@/components/Motion";
import { ToTop } from "@/components/ToTop";
import { ScrollFx } from "@/components/ScrollFx";
import { themeScript } from "@/components/ThemeToggle";
import { motionScript } from "@/lib/motion";
import { SITE } from "@/lib/site";
import { publicNav, sitePage } from "@/lib/contenido-sitio";
import { StructuredData } from "@/components/StructuredData";

// Fraunces (titulares, títulos de obras y lectura larga) con su eje «SOFT»,
// de remates redondeados como el trazo del logo, y Figtree (interfaz),
// geométrica como la «a» del logotipo. Fuentes locales con licencia OFL.
const fraunces = localFont({
  variable: "--font-fraunces",
  src: [
    { path: "../../public/fonts/fraunces.woff2", style: "normal", weight: "100 900" },
    { path: "../../public/fonts/fraunces-italic.woff2", style: "italic", weight: "100 900" },
  ],
  display: "swap",
});
const figtree = localFont({
  variable: "--font-figtree",
  src: [
    { path: "../../public/fonts/figtree.woff2", style: "normal", weight: "300 900" },
    { path: "../../public/fonts/figtree-italic.woff2", style: "italic", weight: "300 900" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.tagline,
  authors: [{ name: SITE.owner }],
  openGraph: { siteName: SITE.name, locale: "es_CR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [nav, footer] = await Promise.all([publicNav(), sitePage("pie")]);
  return (
    <html
      lang="es-CR"
      // Desplazamiento suave solo para anclas: al cambiar de página se salta arriba de inmediato.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${fraunces.variable} ${figtree.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <link rel="license" href={SITE.licenseUrl} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#contenido-principal" className="skip-link">Saltar al contenido</a>
        <StructuredData value={{ "@type": "WebSite", name: SITE.name, url: SITE.url, inLanguage: "es-CR", description: SITE.tagline }} />
        <Masthead nav={nav} />
        <main id="contenido-principal" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">{children}</main>
        <SiteFooter nav={nav} content={footer} />
        <ToTop />
        <Motion />
        <ScrollFx />
      </body>
    </html>
  );
}
