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

// Piazzolla (titulares, títulos de obras y lectura larga) y Alegreya Sans
// (interfaz), ambas de Huerta Tipográfica. Fuentes locales con licencia OFL.
const piazzolla = localFont({
  variable: "--font-piazzolla",
  src: [
    { path: "../../public/fonts/piazzolla.woff2", style: "normal", weight: "100 900" },
    { path: "../../public/fonts/piazzolla-italic.woff2", style: "italic", weight: "100 900" },
  ],
  display: "swap",
});
const alegreyaSans = localFont({
  variable: "--font-alegreya-sans",
  src: [
    { path: "../../public/fonts/alegreya-sans-400.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/alegreya-sans-400-italic.woff2", weight: "400", style: "italic" },
    { path: "../../public/fonts/alegreya-sans-500.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/alegreya-sans-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.tagline,
  authors: [{ name: SITE.owner }],
  openGraph: { siteName: SITE.name, locale: "es_CR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-CR"
      // Desplazamiento suave solo para anclas: al cambiar de página se salta arriba de inmediato.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${piazzolla.variable} ${alegreyaSans.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <link rel="license" href={SITE.licenseUrl} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#contenido-principal" className="skip-link">Saltar al contenido</a>
        <Masthead />
        <main id="contenido-principal" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">{children}</main>
        <SiteFooter />
        <ToTop />
        <Motion />
        <ScrollFx />
      </body>
    </html>
  );
}
