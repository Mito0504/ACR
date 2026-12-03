export interface Source {
  label: string;
  url: string;
}

export interface ImageRef {
  url: string;
  thumb?: string;
  /** Original archivado, accesible por el editor desde el panel. */
  original?: string;
  alt: string;
  /** Medidas en píxeles de la imagen principal: dan la proporción sin recortar. */
  width?: number;
  height?: number;
  credit?: string;
  license?: string;
  licenseUrl?: string;
  source?: string;
}

export interface Artist {
  /** Identificador permanente: el slug de PINCEL (p. ej. «amighetti-francisco»). */
  id: string;
  name: string;
  /** «Apellido, Nombre», como lo ordena PINCEL. */
  sortName: string;
  foreign?: boolean;
  born?: number;
  died?: number;
  discipline?: string;
  bio?: string;
  image?: ImageRef;
  sources?: Source[];
}

export interface Work {
  id: string;
  title: string;
  /** Uno o varios autores (identificadores de artista). */
  artists: string[];
  /** Ruta en el árbol de técnicas: «pintura» o «pintura/oleo». */
  technique?: string;
  /** Detalle de la técnica o soporte: «sobre tabla». */
  support?: string;
  /** Año tal como se cataloga: «1950 circa.», «Sfch». */
  year?: string;
  /** Año numérico para ordenar y filtrar. */
  yearNum?: number;
  dimensions?: string;
  /** Temática (slug). */
  theme?: string;
  keywords?: string[];
  /** «Otros datos» de la ficha. */
  notes?: string;
  collection?: string;
  description?: string;
  /** La obra está en dominio público. La fotografía conserva su propia licencia. */
  publicDomain?: boolean;
  image?: ImageRef;
  sources?: Source[];
  /** Identificador de origen (FileMaker / PINCEL), si existe. */
  pincelId?: string;
}

export interface Term {
  slug: string;
  name: string;
  children?: Term[];
}

export interface Recorrido {
  id: string;
  title: string;
  summary: string;
  text: string[];
  works: string[];
  cover?: string;
}

export interface CatalogData {
  version: number;
  artists: Artist[];
  works: Work[];
  techniques: Term[];
  themes: Term[];
  recorridos: Recorrido[];
}

export type ArticleStatus = "borrador" | "publicado";

export interface Article {
  slug: string;
  title: string;
  summary: string;
  /** Markdown. */
  body: string;
  /** Obras y artistas a los que pertenece el artículo. */
  works: string[];
  artists: string[];
  /** Obra cuya imagen sirve de portada (por defecto, la primera). */
  cover?: string;
  kicker?: string;
  author: string;
  references: Source[];
  status: ArticleStatus;
  created: string;
  updated: string;
  published?: string;
}

export interface TocEntry {
  id: string;
  text: string;
  depth: number;
}
