const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, (char) => entities[char]);
}

export function safeHref(value) {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return '';
  if (value.startsWith('#') || /^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function href(path, params = {}) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== '' && value != null) query.set(name, value);
  }
  return query.size ? `${path}?${query}` : path;
}

export const fold = (value = '') => String(value ?? '').toLocaleLowerCase('es-CR')
  .replaceAll('ñ', '\uE000').normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('\uE000', 'ñ');

export const byName = (a, b) => a.localeCompare(b, 'es-CR', { numeric: true, sensitivity: 'base' });
export const slugify = (value) => fold(value).replaceAll('ñ', 'n').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const shortDate = (value) => new Intl.DateTimeFormat('es-CR', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
}).format(new Date(value));
export const number = new Intl.NumberFormat('es-CR');
export const humanCount = (count, one, many) => `${number.format(count)} ${count === 1 ? one : many}`;

const paths = {
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  grid: '<rect x="3.5" y="3.5" width="6" height="6"/><rect x="14.5" y="3.5" width="6" height="6"/><rect x="3.5" y="14.5" width="6" height="6"/><rect x="14.5" y="14.5" width="6" height="6"/>',
  person: '<circle cx="12" cy="7.5" r="3.6"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/>',
  brush: '<path d="M10 14 18 4a1.5 1.5 0 0 1 2 2L12 16"/><path d="M12 16c1 4-3 5-8.5 5 2-1 2.5-2 2.5-4a3.3 3.3 0 0 1 6-1Z"/>',
  tag: '<path d="M3.5 4h7l10 10-7 7-10-10V4Z"/><circle cx="7.5" cy="8" r="1"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  gallery: '<rect x="3" y="4" width="18" height="16"/><path d="m4 17 5-6 4 4 2-2 5 5"/><circle cx="16.5" cy="8.5" r="1.25"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  prev: '<path d="m14.5 6-6 6 6 6"/>',
  next: '<path d="m9.5 6 6 6-6 6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>',
  book: '<path d="M12 6c-3-2-5-2-8-1v14c3-1 5-1 8 1 3-2 5-2 8-1V5c-3-1-5-1-8 1v14"/>'
};

export function icon(name, klass = '') {
  return `<svg class="icon ${klass}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`;
}

export const brand = '<a class="wordmark" aria-label="arte.cr, inicio" href="/">arte<span>.cr</span></a>';

const nav = [
  ['Obras', '/obras'], ['Artistas', '/artistas'], ['Cronología', '/cronologia'],
  ['Exposiciones', '/exposiciones'], ['Artículos', '/articulos']
];

export function layout({ title, description = 'Pinacoteca digital y revista del arte costarricense.', path = '/', body,
  editor = false, noindex = false, className = '', preload = '' }) {
  const current = (url) => path === url || path.startsWith(`${url}/`)
    || (url === '/obras' && path.startsWith('/obra/')) || (url === '/articulos' && path.startsWith('/articulo/'));
  return `<!doctype html>
<html lang="es-CR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title ? `${title} · arte.cr` : 'arte.cr — Pinacoteca digital de Costa Rica')}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta name="theme-color" content="#f8f5ee">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" as="font" href="/fonts/instrument-serif.woff2" type="font/woff2" crossorigin>
${preload ? `<link rel="preload" as="image" href="${esc(preload)}">` : ''}
<link rel="stylesheet" href="/styles.css">
<script type="module" src="/client.js"></script>
</head>
<body class="${esc(className)}">
<a href="#contenido" class="skip-link">Saltar al contenido</a>
<header class="masthead">
  <div class="wrap header-inner">
    ${brand}
    <button type="button" class="icon-button mobile-menu" data-menu aria-expanded="false" aria-controls="main-nav" aria-label="Abrir menú">${icon('menu')}</button>
    <nav id="main-nav" class="main-nav" aria-label="Navegación principal">
      ${nav.map(([label, url]) => `<a href="${url}"${current(url) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
    </nav>
    <a class="header-search" href="/buscar" data-search>${icon('search')}<span>Buscar</span><kbd aria-hidden="true">/</kbd></a>
  </div>
</header>
<main id="contenido" tabindex="-1">${body}</main>
<footer class="site-footer">
  <div class="wrap footer-main">
    <div class="footer-brand">${brand}<p>Pinacoteca digital y revista del arte costarricense.</p></div>
    <nav aria-label="Explorar el archivo">
      <a href="/obras">Obras</a><a href="/artistas">Artistas</a><a href="/cronologia">Cronología</a>
    </nav>
    <nav aria-label="Publicaciones y proyecto">
      <a href="/exposiciones">Exposiciones</a><a href="/articulos">Artículos</a><a href="/recursos">Recursos</a>
    </nav>
    <nav aria-label="Información del sitio">
      <a href="/sobre-el-proyecto">Sobre el proyecto</a><a href="/editorial">${editor ? 'Panel editorial' : 'Acceso editorial'}</a>
    </nav>
  </div>
  <div class="wrap footer-note">Las fichas indican la procedencia y los créditos de cada pieza.</div>
</footer>
<dialog id="quick-search" class="quick-search" aria-labelledby="quick-title">
  <div class="dialog-heading"><h2 id="quick-title">Buscar en arte.cr</h2><form method="dialog"><button class="icon-button" aria-label="Cerrar búsqueda">${icon('close')}</button></form></div>
  <form class="search-box" action="/buscar">
    <label class="sr-only" for="quick-q">Obra, artista o tema</label>
    <input id="quick-q" name="q" type="search" placeholder="Obra, artista o tema" required>
    <button class="button" type="submit">${icon('search')} Buscar</button>
  </form>
  <a class="text-link" href="/obras#filtros">Búsqueda avanzada de obras</a>
</dialog>
</body></html>`;
}

export function crumbs(parts) {
  return `<nav class="breadcrumbs" aria-label="Ruta de navegación"><a href="/">Inicio</a>${parts.map(([label, url]) =>
    `<span aria-hidden="true">/</span>${url ? `<a href="${esc(url)}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`}`).join('')}</nav>`;
}

export function pageIntro({ label, title, lead = '', extra = '' }) {
  return `<header class="page-intro"><p class="eyebrow">${esc(label)}</p><h1>${esc(title)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}${extra}</header>`;
}

export function image({ url, thumb, alt, color }, { lazy = true, small = false, klass = '', priority = false } = {}) {
  const src = safeHref(small && thumb ? thumb : url);
  if (!src) return `<span class="missing-image ${klass}">${icon('gallery')}<span>Imagen no disponible</span></span>`;
  return `<img class="${klass}" src="${esc(src)}" alt="${esc(alt)}" decoding="async"${lazy ? ' loading="lazy"' : ''}${priority ? ' fetchpriority="high"' : ''}>`;
}

export function empty(text, link = '', label = '') {
  return `<div class="empty-state"><p>${esc(text)}</p>${link ? `<a class="text-link" href="${esc(link)}">${esc(label)}</a>` : ''}</div>`;
}
