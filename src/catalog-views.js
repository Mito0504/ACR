import {
  works, exhibitions, sortedArtists, artistById, workById, artistName, workArtists, artistSpan, yearLabel,
  worksFor, groups, searchWorks, filtersFrom, techniques, themes, keywords, sortOptions, firstLetter,
  paginate, matchesQuery
} from './catalog.js';
import { byName, crumbs, empty, esc, href, humanCount, icon, image, pageIntro, safeHref } from './html.js';

export const workUrl = (work) => `/obra/${work.id}`;
export const artistUrl = (artist) => `/artistas/${artist.id}`;
export const articleUrl = (article) => `/articulo/${article.slug}`;
export const exhibitionUrl = (show) => `/exposiciones/${show.id}`;

export function sourcesList(sources = []) {
  return sources.filter((source) => safeHref(source.url)).map((source) =>
    `<li><a href="${esc(safeHref(source.url))}" rel="noopener">${esc(source.label)}</a></li>`).join('');
}

export function workCard(work) {
  return `<article class="work-card"><a class="work-card-link" href="${workUrl(work)}">
    <div class="work-image">${image(work.image ?? {}, { small: true })}</div>
    <div class="work-card-text"><p class="work-meta">${esc(work.type)} <span aria-hidden="true">·</span> ${esc(yearLabel(work))}</p>
    <h3>${esc(work.title)}</h3><p class="work-artist">${esc(artistName(work))}</p></div>
  </a></article>`;
}

export const workGrid = (list) => `<div class="work-grid">${list.map(workCard).join('')}</div>`;

export function artistCard(artist) {
  const distinctWorks = worksFor(artist.id);
  const sample = distinctWorks.find((work) => work.image?.url);
  const thumb = artist.image || sample?.image;
  return `<article class="artist-card"><a href="${artistUrl(artist)}">
    <div class="artist-image">${thumb ? image(thumb, { small: true }) : `<span class="artist-monogram" aria-hidden="true">${esc(artist.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join(''))}</span>`}</div>
    <div class="artist-card-text"><h3>${esc(artist.name)}</h3>
    <p>${[artistSpan(artist), artist.discipline].filter(Boolean).map(esc).join(' · ')}</p>
    <span class="work-meta">${humanCount(distinctWorks.length, 'obra', 'obras')}</span></div>
  </a></article>`;
}

export function articleImage(article) {
  return workById.get(article.cover || article.work)?.image ?? artistById.get(article.artist)?.image;
}

export function articleCard(article) {
  const art = articleImage(article);
  const type = article.work ? 'Obra comentada' : 'Perfil de artista';
  return `<article class="story-card"><a href="${articleUrl(article)}">
    ${art ? `<div class="story-image">${image(art, { small: true })}</div>` : ''}
    <div class="story-copy"><p class="eyebrow">${type}</p><h3>${esc(article.title)}</h3><p>${esc(article.summary)}</p>
    <span class="text-link">Leer artículo</span></div>
  </a></article>`;
}

function sectionHead(title, path, action) {
  return `<div class="section-heading"><h2>${esc(title)}</h2>${path ? `<a class="text-link" href="${esc(path)}">${esc(action)}</a>` : ''}</div>`;
}

export const shortcuts = [
  ['Obras', 'grid', '/obras'], ['Artistas', 'person', '/artistas'],
  ['Técnicas', 'brush', '/obras?por=tecnica'], ['Temas', 'tag', '/obras?por=tema'],
  ['Cronología', 'clock', '/cronologia'], ['Exposiciones', 'gallery', '/exposiciones']
];

const featuredIds = ['paisaje-de-guanacaste', 'domingueando', 'la-quema-del-meson', 'paisaje-de-puntarenas'];

export function home(articles) {
  const feature = workById.get('alegoria-del-cafe-y-el-banano');
  const selections = featuredIds.map((id) => workById.get(id)).filter(Boolean);
  const latest = articles.slice(0, 3);
  const show = exhibitions[0];
  return `
    <div class="wrap">
      <section class="home-hero" aria-labelledby="home-title">
        <div class="hero-copy">
          <p class="eyebrow">Pinacoteca digital</p>
          <h1 id="home-title">El arte de<br><em>Costa Rica.</em></h1>
          <p class="hero-lead">Obras, artistas e historias para recorrer el patrimonio visual costarricense.</p>
          <div class="hero-actions"><a class="button" href="/obras">Explorar obras</a><a class="text-link" href="/articulos">Leer artículos</a></div>
        </div>
        <figure class="hero-figure">
          <a class="hero-art" href="${workUrl(feature)}">${image(feature.image, { lazy: false, priority: true })}</a>
          <figcaption>
            <div><a href="${workUrl(feature)}"><em>${esc(feature.title)}</em></a><span> · ${esc(artistName(feature))}</span></div>
            <span class="hero-year">${esc(yearLabel(feature))}</span>
          </figcaption>
        </figure>
      </section>
      <section class="archive-panel" aria-labelledby="archive-head">
        <div class="archive-top">
          <h2 id="archive-head">Explora el archivo</h2>
          <form class="search-box" action="/buscar">
            <label for="archive-q" class="sr-only">Nombre de obra, artista o palabra clave</label>
            ${icon('search')}
            <input id="archive-q" type="search" name="q" placeholder="Nombre de obra, artista o palabra clave" required>
            <button class="button" type="submit">Buscar</button>
          </form>
        </div>
        <nav class="shortcuts" aria-label="Formas de explorar el archivo">
          ${shortcuts.map(([label, glyph, url]) => `<a href="${url}">${icon(glyph)}<span>${label}</span></a>`).join('')}
        </nav>
      </section>
      <section class="home-section" aria-labelledby="home-works">
        <div class="section-heading"><h2 id="home-works">Obras de la colección</h2><a class="text-link" href="/obras">Ver catálogo</a></div>
        ${workGrid(selections)}
      </section>
    </div>
    ${show ? `<section class="exhibit-strip"><div class="wrap exhibit-inner">
      <a class="exhibit-picture" href="${exhibitionUrl(show)}">${image(workById.get(show.cover)?.image ?? {})}</a>
      <div><p class="eyebrow">Exposición virtual</p><h2>${esc(show.title)}</h2><p>${esc(show.summary)}</p>
      <a class="button button-light" href="${exhibitionUrl(show)}">Visitar exposición</a></div>
    </div></section>` : ''}
    <div class="wrap">
      ${latest.length ? `<section class="home-section stories-section">
        ${sectionHead('Artículos', '/articulos', 'Ver todos los artículos')}
        <div class="stories-grid">${latest.map(articleCard).join('')}</div>
      </section>` : ''}
      <section class="home-section timeline-inset">
        <div class="section-heading"><h2>El arte a través del tiempo</h2><a href="/cronologia" class="text-link">Ver cronología</a></div>
        ${decadeLinks('/cronologia')}
      </section>
    </div>`;
}

function option(value, label, selected) {
  return `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
}

function select(label, name, values, selected, placeholder) {
  return `<label>${esc(label)}<select name="${name}">${placeholder ? option('', placeholder, selected) : ''}${values.map(([value, title]) => option(value, title, selected)).join('')}</select></label>`;
}

function searchControl(q, scope = '/buscar', placeholder = 'Obra, artista o tema') {
  return `<form class="search-box search-page-form" action="${scope}">
    ${icon('search')}<label for="page-q" class="sr-only">Término de búsqueda</label>
    <input id="page-q" type="search" name="q" maxlength="120" value="${esc(q)}" placeholder="${esc(placeholder)}">
    <button type="submit" class="button">Buscar</button>
  </form>`;
}

function indexLinks(entries, toUrl, selected) {
  return `<div class="choice-links">${entries.map(([key, label]) =>
    `<a href="${esc(toUrl(key))}"${key === selected ? ' aria-current="true"' : ''}>${esc(label)}</a>`).join('')}</div>`;
}

function decadesOfWorks() {
  const counts = new Map();
  for (const { year } of works) {
    if (year == null) continue;
    const decade = Math.floor(year / 10) * 10;
    counts.set(decade, (counts.get(decade) ?? 0) + 1);
  }
  return [...counts.entries()].sort(([a], [b]) => a - b);
}

function decadeLinks(path, selected = 0) {
  const decades = decadesOfWorks();
  return `<div class="decade-list" aria-label="Explorar por década">
    ${decades.map(([year, count]) => `<a href="${esc(path === '/obras' ? href(path, { por: 'anio', desde: year, hasta: year + 9 }) : href(path, { decada: year }))}"${year === selected ? ' aria-current="true"' : ''}>
      <span class="decade-year">${year}</span><span>${humanCount(count, 'obra', 'obras')}</span>
    </a>`).join('')}
  </div>`;
}

function browseField(filters) {
  const { por, artista, inicial, desde, hasta, tecnica, tema, palabra } = filters;
  const values = (items) => items.map((value) => [value, value]);
  const go = (key) => (value) => href('/obras', { por, [key]: value });
  switch (por) {
    case 'artista': return indexLinks(sortedArtists.map(({ id, name }) => [id, name]), go('artista'), artista);
    case 'titulo': return indexLinks(values([...new Set(works.map((work) => firstLetter(work.title)))].sort(byName)), go('inicial'), inicial);
    case 'anio': return decadeLinks('/obras', desde && hasta === desde + 9 ? desde : 0);
    case 'tecnica': return indexLinks(values(techniques), go('tecnica'), tecnica);
    case 'tema': return indexLinks(values(themes), go('tema'), tema);
    case 'palabra': return indexLinks(values(keywords), go('palabra'), palabra);
    default: return '';
  }
}

function pagination(result, path, query) {
  const { page, pages } = result;
  if (pages < 2) return '';
  const url = (number) => esc(href(path, { ...query, pagina: number }));
  return `<nav class="pagination" aria-label="Páginas de resultados">
    ${page > 1 ? `<a class="button button-outline" href="${url(page - 1)}">Anterior</a>` : ''}
    <span>Página ${page} de ${pages}</span>
    ${page < pages ? `<a class="button button-outline" href="${url(page + 1)}">Siguiente</a>` : ''}
  </nav>`;
}

export function catalogPage(params) {
  const filters = filtersFrom(params);
  const results = paginate(searchWorks(filters), params.get('pagina'));
  const { q, por, artista, inicial, desde, hasta, tecnica, tema, palabra, orden } = filters;
  const active = Boolean(q || artista || inicial || desde || hasta || tecnica || tema || palabra);
  const values = (items) => items.map((value) => [value, value]);
  return `<div class="wrap interior">
    ${crumbs([['Obras']])}
    ${pageIntro({ label: 'Pinacoteca', title: 'Obras', lead: 'Consulta el catálogo por título, artista, año, técnica, tema o palabras clave.' })}
    <nav class="index-tabs" aria-label="Índices del catálogo">
      <a href="/obras"${!por ? ' aria-current="true"' : ''}>Todas</a>
      ${Object.entries(groups).map(([key, label]) => `<a href="${href('/obras', { por: key })}"${key === por ? ' aria-current="true"' : ''}>${label}</a>`).join('')}
    </nav>
    ${por ? `<div class="browse-field">${browseField(filters)}</div>` : ''}
    <form class="catalog-filter" id="filtros" action="/obras">
      ${por ? `<input type="hidden" name="por" value="${por}">` : ''}
      ${inicial ? `<input type="hidden" name="inicial" value="${esc(inicial)}">` : ''}
      <div class="filter-primary">
        <label>${por ? `Buscar por ${groups[por].toLocaleLowerCase('es-CR')}` : 'Buscar en las obras'}<input type="search" name="q" maxlength="120" value="${esc(q)}" placeholder="Escribe un término"></label>
        ${select('Ordenar por', 'orden', Object.entries(sortOptions), orden)}
      </div>
      <details${artista || tecnica || tema || palabra || desde || hasta ? ' open' : ''}>
        <summary>Búsqueda avanzada${icon('chevron')}</summary>
        <div class="filter-advanced">
          ${select('Artista', 'artista', sortedArtists.map(({ id, name }) => [id, name]), artista, 'Cualquier artista')}
          ${select('Técnica', 'tecnica', values(techniques), tecnica, 'Cualquier técnica')}
          ${select('Tema', 'tema', values(themes), tema, 'Cualquier tema')}
          ${select('Palabra clave', 'palabra', values(keywords), palabra, 'Cualquier palabra')}
          <label>Desde el año<input name="desde" type="number" min="1" max="9999" value="${desde}" placeholder="Ej. 1890"></label>
          <label>Hasta el año<input name="hasta" type="number" min="1" max="9999" value="${hasta}" placeholder="Ej. 1950"></label>
        </div>
      </details>
      <div class="filter-actions"><button class="button" type="submit">${icon('search')} Buscar obras</button>${active ? '<a class="text-link" href="/obras">Limpiar filtros</a>' : ''}</div>
    </form>
    <section class="page-section" aria-labelledby="work-results">
      <div class="results-heading"><h2 id="work-results">${active ? 'Resultados' : 'Catálogo de obras'}</h2><p>${humanCount(results.total, 'obra', 'obras')}</p></div>
      ${desde && hasta && desde > hasta ? empty('El año inicial debe ser anterior o igual al año final.') : ''}
      ${results.total ? workGrid(results.items) : empty('No hay obras que coincidan con estos filtros.', '/obras', 'Ver todas las obras')}
      ${pagination(results, '/obras', filters)}
    </section>
  </div>`;
}

export function artistsPage(params) {
  const letters = [...new Set(sortedArtists.map((artist) => firstLetter(artist.sortName || artist.name)))].sort(byName);
  const initial = params.get('inicial');
  const q = (params.get('q') ?? '').trim().slice(0, 120);
  const filtered = sortedArtists.filter((artist) =>
    (!letters.includes(initial) || firstLetter(artist.sortName || artist.name) === initial)
    && matchesQuery(`${artist.name} ${artist.sortName ?? ''} ${artist.discipline ?? ''}`, q));
  const results = paginate(filtered, params.get('pagina'));
  return `<div class="wrap interior">
    ${crumbs([['Artistas']])}
    ${pageIntro({ label: 'Índice alfabético', title: 'Artistas', lead: 'Conoce a quienes han dado forma al arte costarricense y recorre sus obras en el archivo.' })}
    ${searchControl(q, '/artistas', 'Buscar por nombre o disciplina')}
    ${indexLinks([['', 'Todos'], ...letters.map((label) => [label, label])], (inicial) => href('/artistas', { inicial, q }), letters.includes(initial) ? initial : '')}
    <section class="page-section"><div class="results-heading"><h2>Directorio</h2><p>${humanCount(results.total, 'artista', 'artistas')}</p></div>
      ${results.total ? `<div class="artist-grid">${results.items.map(artistCard).join('')}</div>` : empty('No encontramos artistas con esos criterios.', '/artistas', 'Ver todos los artistas')}
      ${pagination(results, '/artistas', { inicial: initial, q })}
    </section>
  </div>`;
}

export function searchPage(params, articles) {
  const q = (params.get('q') ?? '').trim().slice(0, 120);
  const type = ['obras', 'artistas', 'articulos', 'exposiciones'].includes(params.get('tipo')) ? params.get('tipo') : '';
  const found = [
    { key: 'obras', title: 'Obras', items: q ? searchWorks({ q }) : [], render: workGrid },
    { key: 'artistas', title: 'Artistas', items: q ? sortedArtists.filter((artist) => matchesQuery(`${artist.name} ${artist.discipline} ${artist.bio}`, q)) : [],
      render: (items) => `<div class="artist-grid">${items.map(artistCard).join('')}</div>` },
    { key: 'articulos', title: 'Artículos', items: q ? articles.filter((article) => matchesQuery(
      `${article.title} ${article.author} ${article.summary} ${article.body} ${workById.get(article.work)?.title ?? ''} ${artistById.get(article.artist)?.name ?? ''}`, q)) : [],
      render: (items) => `<div class="stories-grid">${items.map(articleCard).join('')}</div>` },
    { key: 'exposiciones', title: 'Exposiciones', items: q ? exhibitions.filter((show) => matchesQuery(`${show.title} ${show.summary}`, q)) : [],
      render: (items) => `<div class="exhibitions-grid">${items.map(exhibitionCard).join('')}</div>` }
  ];
  const total = found.reduce((sum, group) => sum + group.items.length, 0);
  const selected = found.find((group) => group.key === type);
  const filtered = selected ? [selected] : found;
  return `<div class="wrap interior">
    ${crumbs([['Buscar']])}
    ${pageIntro({ label: 'Pinacoteca y revista', title: 'Buscar en el archivo' })}
    ${searchControl(q)}
    <a class="text-link" href="/obras#filtros">Búsqueda avanzada de obras</a>
    ${q ? `<nav class="index-tabs" aria-label="Tipo de resultado">
      <a href="${esc(href('/buscar', { q }))}"${!type ? ' aria-current="true"' : ''}>Todo (${total})</a>
      ${found.map((group) => `<a href="${esc(href('/buscar', { q, tipo: group.key }))}"${type === group.key ? ' aria-current="true"' : ''}>${group.title} (${group.items.length})</a>`).join('')}
    </nav>
    ${filtered.some((group) => group.items.length) ? filtered.filter((group) => group.items.length).map((group) => {
      const results = paginate(group.items, selected ? params.get('pagina') : 1, selected ? 12 : 4);
      return `<section class="page-section">${sectionHead(group.title, !selected && results.pages > 1 ? href('/buscar', { q, tipo: group.key }) : '', 'Ver todos')}
        ${group.render(results.items)}${selected ? pagination(results, '/buscar', { q, tipo: type }) : ''}</section>`;
    }).join('') : empty(`No encontramos resultados para «${q}».`, '/obras', 'Explorar obras')}` : `<nav class="shortcuts search-shortcuts" aria-label="Explorar el catálogo">${shortcuts.map(([label, glyph, url]) => `<a href="${url}">${icon(glyph)}<span>${label}</span></a>`).join('')}</nav>`}
  </div>`;
}

function imageNotes(asset) {
  if (!asset?.url) return '';
  return `<p class="image-credit">${esc(asset.credit)}${asset.license ? ` · ${asset.licenseUrl ? `<a href="${esc(safeHref(asset.licenseUrl))}">${esc(asset.license)}</a>` : esc(asset.license)}` : ''}
    ${asset.source ? ` · <a href="${esc(safeHref(asset.source))}" rel="noopener">Imagen de origen</a>` : ''}</p>`;
}

export { imageNotes, sectionHead };

function artworkViewer(work) {
  if (!work.image?.url) return `<figure class="detail-figure"><div class="detail-image">${image({})}</div></figure>`;
  return `<figure class="detail-figure">
    <div class="detail-image"><a href="${esc(safeHref(work.image.url))}" data-open-viewer>${image(work.image, { lazy: false, priority: true })}<span class="zoom-label">${icon('expand')} Ampliar imagen</span></a></div>
    <figcaption>${imageNotes(work.image)}</figcaption>
  </figure>
  <dialog class="art-viewer" id="art-viewer" aria-labelledby="viewer-title">
    <div class="viewer-bar"><h2 id="viewer-title">${esc(work.title)}</h2>
      <div class="viewer-actions">
        <button class="icon-button" type="button" data-zoom="out" aria-label="Alejar">${icon('minus')}</button>
        <output data-scale aria-live="polite">100%</output>
        <button class="icon-button" type="button" data-zoom="in" aria-label="Acercar">${icon('plus')}</button>
        <button class="icon-button" type="button" data-zoom="reset" title="Restablecer zoom" aria-label="Restablecer zoom">1:1</button>
        <form method="dialog"><button class="icon-button" aria-label="Cerrar visor">${icon('close')}</button></form>
      </div>
    </div>
    <div class="viewer-canvas" tabindex="0" aria-label="Usa más y menos para ampliar y las flechas para mover la imagen">
      <img src="${esc(safeHref(work.image.url))}" alt="${esc(work.image.alt)}" draggable="false">
    </div>
  </dialog>`;
}

export function workPage(work, articles, editor) {
  const artist = artistById.get(work.artist);
  const linked = articles.filter((article) => article.work === work.id);
  const related = artist ? worksFor(artist.id).filter((other) => other.id !== work.id).slice(0, 4) : [];
  const credits = workArtists(work);
  const facts = [
    ['Autoría', credits.length ? credits.map((author) => `<a href="${artistUrl(author)}">${esc(author.name)}</a>`).join(' y ') : esc(artistName(work))],
    ['Fecha', esc(yearLabel(work))],
    ['Técnica', work.technique ? `<a href="${esc(href('/obras', { por: 'tecnica', tecnica: work.technique }))}">${esc(work.technique)}</a>` : ''],
    ['Dimensiones', esc(work.dimensions)],
    ['Colección o ubicación', esc(work.collection)]
  ].filter(([, value]) => value);
  return `<div class="wrap interior">
    ${crumbs([['Obras', '/obras'], [work.title]])}
    <div class="detail-grid">
      ${artworkViewer(work)}
      <section class="detail-info">
        <p class="eyebrow">${esc(work.type)}</p><h1>${esc(work.title)}</h1>
        <dl class="facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
        ${work.description ? `<p class="detail-description">${esc(work.description)}</p>` : ''}
        <div class="tags">
          ${work.themes.map((value) => `<a href="${esc(href('/obras', { por: 'tema', tema: value }))}">${esc(value)}</a>`).join('')}
          ${work.tags.map((value) => `<a href="${esc(href('/obras', { por: 'palabra', palabra: value }))}">${esc(value)}</a>`).join('')}
        </div>
        ${work.sources?.length ? `<p class="fact-label">Fuentes</p><ul class="compact-sources">${sourcesList(work.sources)}</ul>` : ''}
        ${editor ? `<a class="text-link" href="${href('/editorial/nuevo', { obra: work.id })}">Escribir sobre esta obra</a>` : ''}
      </section>
    </div>
    ${linked.length ? `<section class="page-section">${sectionHead('Artículos sobre esta obra')}<div class="stories-grid">${linked.map(articleCard).join('')}</div></section>` : ''}
    ${related.length ? `<section class="page-section">${sectionHead('Más de este artista', artistUrl(artist), 'Ver perfil')}${workGrid(related)}</section>` : ''}
  </div>`;
}

export function artistPage(artist, articles, editor, params) {
  const list = worksFor(artist.id);
  const results = paginate(list, params.get('pagina'));
  const direct = articles.filter((article) => article.artist === artist.id || (article.work && list.some(({ id }) => id === article.work)));
  const sampleWork = list.find((work) => work.image?.url);
  const asset = artist.image || sampleWork?.image;
  return `<div class="wrap interior">
    ${crumbs([['Artistas', '/artistas'], [artist.name]])}
    <div class="artist-profile${asset ? ' has-image' : ''}">
      <section>${pageIntro({ label: 'Perfil de artista', title: artist.name, lead: [artistSpan(artist), artist.discipline].filter(Boolean).join(' · ') })}
      ${artist.bio ? `<p class="profile-bio">${esc(artist.bio)}</p>` : ''}
      ${artist.sources?.length ? `<p class="fact-label">Fuentes</p><ul class="compact-sources">${sourcesList(artist.sources)}</ul>` : ''}
      ${editor ? `<a class="text-link" href="${href('/editorial/nuevo', { artista: artist.id })}">Escribir sobre este artista</a>` : ''}</section>
      ${asset ? `<figure>${sampleWork && !artist.image ? `<a href="${workUrl(sampleWork)}">${image(asset, { lazy: false })}</a>` : image(asset, { lazy: false })}
        <figcaption>${sampleWork && !artist.image ? `<em>${esc(sampleWork.title)}</em>` : ''}${imageNotes(asset)}</figcaption></figure>` : ''}
    </div>
    ${direct.length ? `<section class="page-section">${sectionHead('Lecturas relacionadas')}<div class="stories-grid">${direct.map(articleCard).join('')}</div></section>` : ''}
    <section class="page-section"><div class="results-heading"><h2>Obras en el archivo</h2><p>${humanCount(results.total, 'obra', 'obras')}</p></div>
      ${results.total ? workGrid(results.items) : empty('El catálogo todavía no tiene obras de este artista.')}
      ${pagination(results, artistUrl(artist), {})}
    </section>
  </div>`;
}

export function timelinePage(params) {
  const requested = Number(params.get('decada')) || 0;
  const selected = decadesOfWorks().some(([year]) => year === requested) ? requested : 0;
  const chronological = searchWorks({ desde: selected, hasta: selected ? selected + 9 : '', orden: 'antiguas' });
  const dated = chronological.filter((work) => work.year != null);
  const undated = works.filter((work) => work.year == null).length;
  const page = paginate(dated, params.get('pagina'), 20);
  const groups = Map.groupBy(page.items, (work) => work.year);
  return `<div class="wrap interior">
    ${crumbs([['Cronología']])}
    ${pageIntro({ label: 'Historia del arte', title: 'Cronología', lead: 'Recorre por décadas las obras con fecha registrada en el catálogo.' })}
    <div class="timeline-navigation"><a class="text-link"${!selected ? ' aria-current="true"' : ''} href="/cronologia">Todas las décadas</a>
      ${decadeLinks('/cronologia', selected)}</div>
    <section class="page-section">
      <div class="results-heading"><h2>${selected ? `${selected}–${selected + 9}` : 'Obras por año'}</h2><p>${humanCount(page.total, 'obra', 'obras')}</p></div>
      ${groups.size ? `<div class="timeline-rows">${[...groups].map(([year, entries]) => `<div class="timeline-row">
        <h3>${year}</h3><div>${entries.map((work) => `<a class="chron-item" href="${workUrl(work)}">
          <span class="chron-thumb">${image(work.image ?? {}, { small: true })}</span>
          <span><strong>${esc(work.title)}</strong><span>${esc(artistName(work))} · ${esc(work.type)}${work.date ? ` · ${esc(work.date)}` : ''}</span></span>
        </a>`).join('')}</div></div>`).join('')}</div>` : empty('Todavía no hay obras fechadas en este intervalo.')}
      ${pagination(page, '/cronologia', { decada: selected || '' })}
      ${undated ? `<p class="muted">${humanCount(undated, 'obra sin fecha se consulta', 'obras sin fecha se consultan')} en el <a class="text-link" href="/obras">catálogo</a>.</p>` : ''}
    </section>
  </div>`;
}

function exhibitionCard(show) {
  const cover = workById.get(show.cover);
  return `<article class="exhibition-card"><a href="${exhibitionUrl(show)}">
    <div class="exhibition-image">${image(cover?.image ?? {})}</div>
    <div class="exhibition-copy"><p class="eyebrow">${show.status === 'archivo' ? 'Exposición de archivo' : 'Exposición virtual'}</p>
    <h2>${esc(show.title)}</h2><p>${esc(show.summary)}</p><span class="text-link">Ver exposición</span></div>
  </a></article>`;
}

export function exhibitionsPage() {
  const current = exhibitions.filter((show) => show.status !== 'archivo');
  const previous = exhibitions.filter((show) => show.status === 'archivo');
  return `<div class="wrap interior">${crumbs([['Exposiciones']])}
    ${pageIntro({ label: 'Galería virtual', title: 'Exposiciones', lead: 'Recorridos temáticos para mirar las obras en conjunto.' })}
    ${current.length ? `<div class="exhibitions-grid">${current.map(exhibitionCard).join('')}</div>` : ''}
    ${previous.length ? `<section class="page-section">${sectionHead('Exposiciones anteriores')}<div class="exhibitions-grid">${previous.map(exhibitionCard).join('')}</div></section>` : ''}
  </div>`;
}

export function exhibitionPage(show) {
  const cover = workById.get(show.cover);
  return `<div class="wrap interior">${crumbs([['Exposiciones', '/exposiciones'], [show.title]])}
    <div class="exhibition-hero">
      ${pageIntro({ label: 'Exposición virtual', title: show.title, lead: show.summary })}
      ${cover ? `<figure><a href="${workUrl(cover)}">${image(cover.image ?? {}, { lazy: false })}</a>
        <figcaption><a href="${workUrl(cover)}">${esc(cover.title)}</a> · ${esc(artistName(cover))}${imageNotes(cover.image)}</figcaption></figure>` : ''}
    </div>
    ${show.text?.length ? `<div class="editorial-intro">${show.text.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}</div>` : ''}
    <section class="page-section">${sectionHead('Obras de la exposición')}${workGrid(show.works.map((id) => workById.get(id)).filter(Boolean))}</section>
  </div>`;
}

export function resourcesPage() {
  const groups = [
    ['Publicaciones', [
      { label: 'Arte premoderno — guía del Ministerio de Educación Pública', url: 'https://www.mep.go.cr/sites/default/files/media/arte-premoderno.pdf' },
      { label: 'Claves del arte costarricense — el arte moderno', url: 'https://www.mep.go.cr/sites/default/files/media/clavesArte_Moderno.pdf' },
      { label: 'Paisajes diversos: Costa Rica 1890–1950', url: 'https://semanariouniversidad.com/cultura/paisajes-ticos-se-exponen-en-muestra-diversa-e-historica/' }
    ]],
    ['Audiovisuales', [
      { label: 'María Enriqueta Guardia y la Pinacoteca digital — Encuentro cultural', url: 'https://www.youtube.com/watch?v=3d7cO6zOgkY' }
    ]],
    ['Museos y archivos', [
      { label: 'Pincel — Pinacoteca Costarricense Electrónica', url: 'https://www.artecostarica.cr/' },
      { label: 'Colección artística del Teatro Nacional de Costa Rica', url: 'https://www.teatronacional.go.cr/Galeria/fichas/9/obra-artistica-del-teatro' },
      { label: 'Repositorio Digital del CIICLA de la Universidad de Costa Rica', url: 'https://repositorio.ciicla.ucr.ac.cr/' },
      { label: 'Museo Nacional de Costa Rica', url: 'https://www.museocostarica.go.cr/' }
    ]]
  ];
  return `<div class="wrap interior">${crumbs([['Recursos']])}
    ${pageIntro({ label: 'Para seguir explorando', title: 'Recursos', lead: 'Publicaciones, audiovisuales, museos y archivos para estudiar el arte costarricense.' })}
    <div class="resource-grid">${groups.map(([title, sources]) => `<section><h2>${title}</h2><ul class="resource-list">${sourcesList(sources)}</ul></section>`).join('')}</div>
  </div>`;
}

export function aboutPage() {
  return `<div class="wrap interior">${crumbs([['Sobre el proyecto']])}
    ${pageIntro({ label: 'arte.cr', title: 'Sobre el proyecto', lead: 'Una pinacoteca digital y revista para recorrer el patrimonio visual de Costa Rica.' })}
    <div class="editorial-intro">
      <h2>El catálogo</h2><p>El archivo reúne una selección inicial de obras de artistas costarricenses y de quienes trabajaron en el país. Cada ficha enlaza las fuentes de consulta y los créditos de las imágenes. Las fechas aproximadas se indican por separado de las obras sin fecha.</p>
      <h2>La revista</h2><p>Los artículos amplían el contexto de obras y artistas. Sus referencias y enlaces permiten pasar de la lectura a la consulta del archivo.</p>
      <h2>El punto de partida</h2><p>El proyecto toma como referencia el catálogo de <a href="https://www.artecostarica.cr/">Pincel</a> y la forma de lectura de <a href="https://historia.cr/">historia.cr</a>. Para consultar el acervo original, visita la Pinacoteca Costarricense Electrónica.</p>
    </div>
  </div>`;
}
