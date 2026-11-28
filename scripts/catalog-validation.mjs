import { existsSync } from 'node:fs';
import { safeHref } from '../src/html.js';

const publicDir = new URL('../public/', import.meta.url);
const ids = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const required = (text) => typeof text === 'string' && Boolean(text.trim());
const textList = (list) => Array.isArray(list) && list.every(required);
const year = (value) => value == null || (Number.isInteger(value) && value >= 1 && value <= 9999);
const webUrl = (value) => /^https?:\/\//.test(safeHref(value));

function demand(ok, message) {
  if (!ok) throw new Error(message);
}

function index(rows, label) {
  demand(Array.isArray(rows), `La lista «${label}» debe ser un arreglo.`);
  const map = new Map();
  for (const row of rows) {
    demand(typeof row?.id === 'string' && ids.test(row.id), `Identificador inválido en «${label}».`);
    demand(!map.has(row.id), `Identificador repetido en «${label}»: ${row.id}.`);
    map.set(row.id, row);
  }
  return map;
}

function checkSources(sources, id) {
  demand(Array.isArray(sources) && sources.length && sources.every((source) =>
    required(source?.label) && webUrl(source.url)), `Indica fuentes con título y URL para ${id}.`);
}

function checkImage(asset, id) {
  if (asset == null) return;
  const validUrl = (value) => {
    const url = safeHref(value);
    if (url.startsWith('https://')) return true;
    if (!/^\/media\/[a-zA-Z0-9._/-]+$/.test(url) || url.split('/').some((part) => part === '..')) return false;
    return existsSync(new URL(url.slice(1), publicDir));
  };
  demand(validUrl(asset.url) && (!asset.thumb || validUrl(asset.thumb)), `Falta el archivo de imagen o su URL HTTPS en ${id}.`);
  demand(required(asset.alt) && required(asset.credit) && required(asset.license)
    && webUrl(asset.source) && (!asset.licenseUrl || webUrl(asset.licenseUrl)), `Completa el texto alternativo, los créditos, la licencia y la fuente de la imagen de ${id}.`);
}

export function validateCatalog(data) {
  const artists = index(data.artists, 'artists');
  const works = index(data.works, 'works');
  const shows = index(data.exhibitions, 'exhibitions');

  for (const [id, artist] of artists) {
    demand(required(artist.name) && required(artist.discipline), `Faltan el nombre o la disciplina de ${id}.`);
    demand(year(artist.born) && year(artist.died) && (!artist.born || !artist.died || artist.born <= artist.died), `Fechas inválidas en ${id}.`);
    checkSources(artist.sources, id);
    checkImage(artist.image, id);
  }
  for (const [id, work] of works) {
    demand(required(work.title) && required(work.type) && year(work.year), `Revisa el título, categoría y año de ${id}.`);
    demand(!work.artist || artists.has(work.artist), `La obra ${id} enlaza a un artista que no existe.`);
    demand(!work.coartists || (textList(work.coartists) && new Set(work.coartists).size === work.coartists.length
      && work.coartists.every((artist) => artist !== work.artist && artists.has(artist))), `Revisa las coautorías de ${id}.`);
    demand(textList(work.themes) && textList(work.tags), `Los temas y las palabras clave de ${id} deben ser listas de texto.`);
    checkSources(work.sources, id);
    checkImage(work.image, id);
  }
  for (const [id, show] of shows) {
    demand(required(show.title) && required(show.summary), `Faltan el título o el resumen de ${id}.`);
    demand(works.get(show.cover)?.image?.url, `La portada de ${id} debe enlazar a una obra con imagen.`);
    demand(textList(show.works) && show.works.length && show.works.every((workId) => works.has(workId)), `Revisa las obras de la exposición ${id}.`);
    demand(show.text == null || textList(show.text), `La introducción de ${id} debe contener una lista de párrafos.`);
  }
  return { artists, works, shows };
}
