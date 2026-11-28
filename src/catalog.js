import data from '../data/catalog.json' with { type: 'json' };
import { byName, fold } from './html.js';

export const { artists, works, exhibitions } = data;
export const artistById = new Map(artists.map((artist) => [artist.id, artist]));
export const workById = new Map(works.map((work) => [work.id, work]));
export const exhibitionById = new Map(exhibitions.map((show) => [show.id, show]));
export const workArtists = (work) => [work.artist, ...(work.coartists ?? [])].map((id) => artistById.get(id)).filter(Boolean);
export const artistName = (work) => workArtists(work).map(({ name }) => name).join(' y ') || 'Autoría sin identificar';
export const yearLabel = (work) => work.date || (work.year == null ? 'Sin fecha' : String(work.year));
export const artistSpan = (artist) => [artist.born, artist.died].filter((year) => year != null).join('–');
export const worksFor = (artistId) => works.filter((work) => work.artist === artistId || work.coartists?.includes(artistId));
export const sortedArtists = [...artists].sort((a, b) => byName(a.sortName || a.name, b.sortName || b.name));
export const firstLetter = (value) => fold(value.trim())[0]?.toUpperCase() ?? '';
export const techniques = [...new Set(works.flatMap((work) => [work.type, work.technique]).filter(Boolean))].sort(byName);
export const themes = [...new Set(works.flatMap((work) => work.themes))].sort(byName);
export const keywords = [...new Set(works.flatMap((work) => work.tags))].sort(byName);
export const groups = {
  artista: 'Artista', titulo: 'Título', anio: 'Año', tecnica: 'Técnica', tema: 'Tema', palabra: 'Palabras clave'
};
export const sortOptions = {
  seleccion: 'Selección del archivo', titulo: 'Título (A–Z)', antiguas: 'Más antiguas', recientes: 'Más recientes'
};

const searchText = new Map(works.map((work) => [work.id, fold([
  work.title, artistName(work), work.type, work.technique, yearLabel(work), work.collection,
  work.description, ...work.themes, ...work.tags
].join(' '))]));

export function matchesQuery(haystack, query) {
  const text = fold(haystack);
  return fold(query).trim().split(/\s+/).every((part) => text.includes(part));
}

function yearInput(value) {
  return /^\d{1,4}$/.test(value ?? '') && Number(value) > 0 ? Number(value) : '';
}

export function filtersFrom(params) {
  const field = (key, limit = 120) => (params.get(key) ?? '').trim().slice(0, limit);
  const choice = (key, options, fallback = '') => options.includes(field(key)) ? field(key) : fallback;
  return {
    q: field('q'),
    por: choice('por', Object.keys(groups)),
    artista: choice('artista', [...artistById.keys()]),
    inicial: choice('inicial', [...new Set(works.map((work) => firstLetter(work.title)))]),
    desde: yearInput(field('desde')),
    hasta: yearInput(field('hasta')),
    tecnica: choice('tecnica', techniques),
    tema: choice('tema', themes),
    palabra: choice('palabra', keywords),
    orden: choice('orden', Object.keys(sortOptions), 'seleccion')
  };
}

export function searchWorks(filters = {}) {
  const { q = '', por, artista, inicial, desde, hasta, tecnica, tema, palabra, orden } = filters;
  const words = fold(q).trim().split(/\s+/).filter(Boolean);
  const filtered = works.filter((work) => {
    if (artista && work.artist !== artista && !work.coartists?.includes(artista)) return false;
    if (inicial && firstLetter(work.title) !== inicial) return false;
    if (desde && (work.year == null || work.year < desde)) return false;
    if (hasta && (work.year == null || work.year > hasta)) return false;
    if (tecnica && work.type !== tecnica && work.technique !== tecnica) return false;
    if (tema && !work.themes.includes(tema)) return false;
    if (palabra && !work.tags.includes(palabra)) return false;
    const fields = {
      artista: () => fold(artistName(work)),
      titulo: () => fold(work.title),
      anio: () => fold(yearLabel(work)),
      tecnica: () => fold(`${work.type} ${work.technique ?? ''}`),
      tema: () => fold(work.themes.join(' ')),
      palabra: () => fold(work.tags.join(' '))
    };
    const text = fields[por]?.() ?? searchText.get(work.id);
    return words.every((word) => text.includes(word));
  });

  switch (orden) {
    case 'titulo': return filtered.sort((a, b) => byName(a.title, b.title));
    case 'antiguas': return filtered.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || byName(a.title, b.title));
    case 'recientes': return filtered.sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity) || byName(a.title, b.title));
    default: return filtered;
  }
}

export function paginate(items, requested, size = 12) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(pages, /^\d+$/.test(requested ?? '') ? Math.max(1, Number(requested)) : 1);
  return { page, pages, items: items.slice((page - 1) * size, page * size), total: items.length };
}
