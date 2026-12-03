import { edition, type PageContent } from "./ediciones";
import { NAV } from "./nav";
import { SITE } from "./site";

export const friends = [
  ["Archivo Nacional", "https://www.archivonacional.go.cr/"], ["La Revista", "https://www.larevista.cr/"],
  ["Museo de Arte Costarricense", "https://www.mac.go.cr/"], ["NIC Costa Rica", "https://www.nic.cr/"],
  ["Proinnova UCR", "https://www.proinnova.ucr.ac.cr/"], ["Acción Arte", "https://www.accionarte.org/"],
  ["PINCEL en Facebook", "https://www.facebook.com/pincelcr"],
].map(([label, url]) => ({ label, url }));

export const pageDefaults: Record<string, PageContent> = {
  acerca: { title: "Acerca de arte.cr", body: "arte.cr es una pinacoteca digital del arte costarricense. Consulte las obras y artistas por título, técnica, temática, año o palabras clave.\n\n## La colección\n\nEl catálogo reúne {{obras}} obras de {{artistas}} artistas. Las fichas reúnen fuentes y créditos.\n\n## Un sitio hermano\n\nConozca [historia.cr](https://historia.cr). Para correcciones o aportes, use la página de [contacto](/contacto)." },
  creditos: { title: "Créditos", body: "**Dirección**\n\nEmiliano Céspedes-Pol\n\n**Catálogo de origen**\n\nPINCEL, de María E. Guardia Yglesias, con apoyo de la Universidad de Costa Rica.\n\n**Imágenes**\n\nLas fichas incluyen la procedencia, el crédito y la licencia de cada imagen." },
  contacto: { title: "Contacto", body: "Correcciones a una ficha, propuestas de obras, permisos de imágenes o comentarios sobre la revista." },
  navegacion: { title: "Navegación", body: "", labels: NAV.map((item) => item.label) },
  pie: { title: SITE.owner, body: SITE.tagline, links: friends },
};

export async function sitePage(id: string): Promise<PageContent | undefined> {
  if (!Object.hasOwn(pageDefaults, id)) return undefined;
  return (await edition("pagina", id))?.current.value as PageContent | undefined ?? pageDefaults[id];
}

export async function publicNav() {
  const labels = (await sitePage("navegacion"))?.labels;
  return NAV.map((item, index) => ({ ...item, label: labels?.[index] || item.label }));
}
