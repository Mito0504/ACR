export const SITE = {
  name: "arte.cr",
  title: "arte.cr — Pinacoteca costarricense",
  tagline: "Pinacoteca digital y revista del arte costarricense: obras, artistas, técnicas y ensayos.",
  url: process.env.SITE_URL || "https://arte.cr",
  owner: "Emiliano Céspedes-Pol",
  sister: { name: "historia.cr", url: "https://historia.cr" },
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/deed.es",
  /** Ruta del panel (sin enlace público), igual que en historia.cr. */
  panel: "/Yglesias",
} as const;

/** Obras por página en los listados (PINCEL usa 100; aquí la cuadrícula carga por tandas). */
export const PAGE_SIZE = 60;
