import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Masthead } from "@/components/Masthead";
import { SiteFooter } from "@/components/SiteFooter";
import { Motion } from "@/components/Motion";
import { ToTop } from "@/components/ToTop";
import { themeScript } from "@/components/ThemeToggle";
import { motionScript } from "@/lib/motion";
import { SITE } from "@/lib/site";

// Familia hermana de historia.cr: Instrument Serif para titulares y Source
// Serif para la lectura larga; la interfaz usa DM Sans (historia.cr usa
// Instrument Sans). Fuentes locales con licencia OFL (public/fonts).
const display = localFont({
  variable: "--font-display-face",
  src: [
    { path: "../../public/fonts/instrument-serif.woff2", style: "normal", weight: "400" },
    { path: "../../public/fonts/instrument-serif-italic.woff2", style: "italic", weight: "400" },
  ],
  display: "swap",
});
const reading = localFont({ variable: "--font-reading-face", src: "../../public/fonts/source-serif.woff2", display: "swap" });
const ui = localFont({ variable: "--font-ui-face", src: "../../public/fonts/dm-sans.woff2", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.tagline,
  authors: [{ name: SITE.owner }],
  icons: { icon: "/favicon.svg" },
  openGraph: { siteName: SITE.name, locale: "es_CR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#f7f3ec" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-CR"
      // Desplazamiento suave solo para anclas: al cambiar de página se salta arriba de inmediato.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${display.variable} ${reading.variable} ${ui.variable} h-full`}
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
      </body>
    </html>
  );
}
