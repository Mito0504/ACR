import { renderMarkdown, readingMinutes } from './articles.js';
import { artistById, sortedArtists, works, workById, workArtists, matchesQuery, paginate } from './catalog.js';
import { articleCard, articleImage, articleUrl, artistUrl, imageNotes, sourcesList, workUrl } from './catalog-views.js';
import { byName, crumbs, empty, esc, href, humanCount, icon, image, pageIntro, shortDate } from './html.js';

export function articlesPage(params, articles) {
  const q = (params.get('q') ?? '').trim().slice(0, 120);
  const type = params.get('tipo') ?? '';
  const filtered = articles.filter((article) => {
    if (type === 'obra' && !article.work) return false;
    if (type === 'artista' && !article.artist) return false;
    return matchesQuery(`${article.title} ${article.summary} ${article.author}`, q);
  });
  const { items, page, pages, total } = paginate(filtered, params.get('pagina'), 9);
  const types = [['', 'Todos'], ['obra', 'Obras comentadas'], ['artista', 'Perfiles de artistas']];
  return `<div class="wrap interior">
    ${crumbs([['Artículos']])}
    ${pageIntro({ label: 'Revista de arte.cr', title: 'Artículos', lead: 'Ensayos para mirar de cerca una obra y conocer a quienes la hicieron posible.' })}
    <form class="search-box search-page-form" action="/articulos">
      ${icon('search')}<input type="search" name="q" value="${esc(q)}" maxlength="120" aria-label="Término de búsqueda" placeholder="Buscar por título, resumen o autoría">
      ${type ? `<input type="hidden" name="tipo" value="${esc(type)}">` : ''}<button class="button" type="submit">Buscar</button>
    </form>
    <nav class="index-tabs" aria-label="Tipo de artículo">
      ${types.map(([key, label]) => `<a href="${esc(href('/articulos', { q, tipo: key }))}"${type === key ? ' aria-current="true"' : ''}>${label}</a>`).join('')}
    </nav>
    <section class="page-section">
      <div class="results-heading"><h2>Lecturas</h2><p>${humanCount(total, 'artículo', 'artículos')}</p></div>
      ${items.length ? `<div class="stories-grid">${items.map(articleCard).join('')}</div>` : empty('No hay artículos que coincidan con la búsqueda.', '/articulos', 'Ver todos los artículos')}
      ${pages > 1 ? `<nav class="pagination" aria-label="Páginas de artículos">
        ${page > 1 ? `<a class="button button-outline" href="${esc(href('/articulos', { q, tipo: type, pagina: page - 1 }))}">Anterior</a>` : ''}
        <span>Página ${page} de ${pages}</span>${page < pages ? `<a class="button button-outline" href="${esc(href('/articulos', { q, tipo: type, pagina: page + 1 }))}">Siguiente</a>` : ''}
      </nav>` : ''}
    </section>
  </div>`;
}

export function articlePage(article, origin, editor, preview = false) {
  const { html, headings } = renderMarkdown(article.body);
  const work = workById.get(article.work);
  const artists = work ? workArtists(work) : [artistById.get(article.artist)].filter(Boolean);
  const cover = workById.get(article.cover || article.work);
  const asset = articleImage(article);
  const date = article.publishedAt || article.updatedAt;
  const citation = `${article.author}. (${shortDate(date)}). ${article.title}. arte.cr. ${origin}${articleUrl(article)}`;
  const outline = headings.length || article.references.length ? `<nav class="toc" aria-label="Contenido del artículo">
    <p class="fact-label">Contenido</p><ol>${headings.map(({ id, title, level }) =>
      `<li class="${level === 3 ? 'toc-nested' : ''}"><a href="#${id}">${esc(title)}</a></li>`).join('')}
    ${article.references.length ? '<li><a href="#referencias">Referencias</a></li>' : ''}</ol>
  </nav>` : '';
  return `<div class="wrap interior article-shell">
    ${preview ? `<div class="notice"><strong>Vista previa editorial</strong> <a href="/editorial/editar/${article.slug}">Volver al editor</a></div>` : '<div class="read-progress" data-progress aria-hidden="true"></div>'}
    ${crumbs([['Artículos', '/articulos'], [article.title]])}
    <header class="article-header">
      <p class="eyebrow">${work ? 'Obra comentada' : 'Perfil de artista'}</p>
      <h1>${esc(article.title)}</h1>
      <p class="article-deck">${esc(article.summary)}</p>
      <div class="article-meta"><span>${esc(article.author)}</span><span>${esc(shortDate(date))}</span><span>${readingMinutes(article.body)} min de lectura</span></div>
      ${!preview ? `<div class="article-actions">
        <button class="text-link" type="button" data-copy-citation>Citar artículo</button>
        <button class="text-link" type="button" data-print>Imprimir</button>
        <a class="text-link" href="/articulo/${article.slug}/descargar">Descargar Markdown</a>
        ${editor ? `<a class="text-link" href="/editorial/editar/${article.slug}">Editar artículo</a>` : ''}
      </div>` : ''}
    </header>
    ${asset?.url ? `<figure class="article-cover">
      <div>${image(asset, { lazy: false, priority: true })}</div>
      <figcaption>${cover ? `<a href="${workUrl(cover)}"><em>${esc(cover.title)}</em></a>` : ''}${imageNotes(asset)}</figcaption>
    </figure>` : ''}
    <div class="article-layout${outline ? ' has-outline' : ''}">
      ${outline}
      <article class="reading-body" data-reading-body>
        ${html}
        ${article.references.length ? `<section id="referencias" class="article-references"><h2>Referencias</h2><ol>${sourcesList(article.references)}</ol></section>` : ''}
      </article>
      <aside class="article-related" aria-label="Ficha del archivo">
        <p class="fact-label">${work ? 'Obra en el archivo' : 'Artista en el archivo'}</p>
        ${work ? `<h2><a href="${workUrl(work)}">${esc(work.title)}</a></h2>` : ''}
        ${artists.length ? `<p>${artists.map((artist) => `<a href="${artistUrl(artist)}">${esc(artist.name)}</a>`).join(' y ')}</p>` : ''}
        ${work ? `<p class="muted">${[work.date || work.year, work.technique, work.collection].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
      </aside>
    </div>
    ${!preview ? `<dialog class="quick-search citation-dialog" id="citation" aria-labelledby="citation-title">
      <div class="dialog-heading"><h2 id="citation-title">Citar artículo</h2>
      <form method="dialog"><button class="icon-button" aria-label="Cerrar cita">${icon('close')}</button></form></div>
      <p id="citation-text">${esc(citation)}</p><button type="button" class="button" data-copy-text>Copiar cita</button><p aria-live="polite" data-copy-status></p>
    </dialog>` : ''}
  </div>`;
}

export function loginView({ sites, local, error = '' }) {
  return `<div class="wrap interior editor-width">
    ${crumbs([['Acceso editorial']])}
    ${pageIntro({ label: 'arte.cr', title: 'Acceso editorial' })}
    ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
    ${sites ? `<p>El panel requiere la cuenta autorizada para editar arte.cr.</p>
      <a class="button" href="/signin-with-chatgpt?return_to=%2Feditorial" target="_top">Iniciar sesión con ChatGPT</a>` : ''}
    ${local ? `<form method="post" action="/editorial/acceso" class="editor-login">
      <label>Contraseña editorial<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="button" type="submit">Entrar</button>
    </form>` : ''}
    ${!sites && !local ? '<p>El acceso editorial necesita configuración en esta instalación.</p>' : ''}
  </div>`;
}

export function editorialIndex(articles, local) {
  return `<div class="wrap interior">
    ${crumbs([['Panel editorial']])}
    ${pageIntro({ label: 'Revista de arte.cr', title: 'Panel editorial', lead: 'Redacta, revisa y publica artículos vinculados a obras o artistas.' })}
    <div class="editor-actions"><a class="button" href="/editorial/nuevo">Nuevo artículo</a>
    ${local ? '<form action="/editorial/salir" method="post"><button class="text-link" type="submit">Cerrar sesión</button></form>' : ''}</div>
    <div class="editor-list">
      ${articles.map((article) => `<article>
        <div><span class="work-meta">${article.status === 'borrador' ? 'Borrador' : 'Publicado'} · ${esc(shortDate(article.updatedAt))}</span>
        <h2><a href="/editorial/editar/${article.slug}">${esc(article.title)}</a></h2>
        <p>${esc(article.summary)}</p></div>
        <div class="editor-actions"><a class="text-link" href="/editorial/editar/${article.slug}">Editar</a>
          <a class="text-link" href="${article.status === 'publicado' ? articleUrl(article) : `/editorial/vista/${article.slug}`}">${article.status === 'publicado' ? 'Ver publicado' : 'Vista previa'}</a></div>
      </article>`).join('')}
    </div>
  </div>`;
}

const toSelectOptions = (rows, current, emptyLabel) => `<option value="">${emptyLabel}</option>${rows.map(([id, label]) => `<option value="${id}"${id === current ? ' selected' : ''}>${esc(label)}</option>`).join('')}`;

export function editView({ value = {}, existing = null, errors = [], revisions = [], saved = false,
  restoration = null, restoreAvailable = false }) {
  const options = [...works].sort((a, b) => byName(a.title, b.title)).map((work) => [work.id, work.title]);
  const refer = value.referencesText ?? value.references?.map(({ label, url }) => `${label} | ${url}`).join('\n') ?? '';
  const action = existing ? `/editorial/editar/${existing.slug}` : '/editorial/nuevo';
  const status = existing?.status === 'publicado' ? 'Publicado' : 'Borrador';
  return `<div class="wrap interior editor-width">
    ${crumbs([['Panel editorial', '/editorial'], [existing ? 'Editar artículo' : 'Nuevo artículo']])}
    ${pageIntro({ label: 'Panel editorial', title: existing ? 'Editar artículo' : 'Nuevo artículo' })}
    ${errors.length ? `<div class="form-error" role="alert"><ul>${errors.map((error) => `<li>${esc(error)}</li>`).join('')}</ul></div>` : ''}
    ${saved ? '<p class="notice" role="status">Artículo guardado.</p>' : ''}
    ${restoration !== null ? `<p class="notice" role="status">Cargaste la revisión ${restoration} en el editor. Guarda para aplicar los cambios.</p>` : ''}
    ${existing ? `<div class="editor-actions editor-state"><span class="work-meta">${status}</span>
      <a class="text-link" href="/editorial/vista/${existing.slug}">Vista guardada</a>
      ${existing.status === 'publicado' ? `<a class="text-link" href="${articleUrl(existing)}">Ver publicado</a>` : ''}</div>` : ''}
    <form action="${action}" method="post" class="article-editor" data-article-editor>
      ${existing ? `<input type="hidden" name="revision" value="${existing.revision}">` : ''}
      <label>Título<input name="title" maxlength="140" value="${esc(value.title)}" required></label>
      <div class="editor-fields">
        <label>Autoría<input name="author" maxlength="100" value="${esc(value.author)}" required></label>
        <label>Enlace permanente<input name="slug" maxlength="100" value="${esc(existing?.slug ?? value.slug)}"${existing ? ' readonly' : ' placeholder="Se genera a partir del título"'}></label>
      </div>
      <label>Resumen<textarea name="summary" rows="3" maxlength="330" required>${esc(value.summary)}</textarea></label>
      <fieldset>
        <legend>Vínculo con el archivo</legend><p class="muted">Selecciona una obra o un artista.</p>
        <div class="editor-fields">
          <label>Obra<select name="work">${toSelectOptions(options, value.work, 'Seleccionar obra')}</select></label>
          <label>Artista<select name="artist">${toSelectOptions(sortedArtists.map(({ id, name }) => [id, name]), value.artist, 'Seleccionar artista')}</select></label>
        </div>
        <label>Imagen de portada <span class="muted">(opcional)</span><select name="cover">${toSelectOptions(options.filter(([id]) => workById.get(id).image?.url), value.cover, 'Usar la imagen de la ficha si está disponible')}</select></label>
      </fieldset>
      <div class="editor-body">
        <label for="article-body">Texto en Markdown</label>
        <div class="markdown-toolbar" aria-label="Formato de texto">
          <button type="button" data-format="heading">Título de sección</button>
          <button type="button" data-format="bold"><strong>Negrita</strong></button>
          <button type="button" data-format="italic"><em>Cursiva</em></button>
          <button type="button" data-format="link">Enlace</button>
          <button type="button" data-format="quote">Cita</button>
          <button type="button" data-format="list">Lista</button>
        </div>
        <textarea id="article-body" name="body" rows="16" maxlength="28000" required>${esc(value.body)}</textarea>
      </div>
      <label>Referencias <span class="muted">(opcional)</span>
        <textarea name="references" rows="4" maxlength="6000" placeholder="Nombre de la fuente | https://ejemplo.cr">${esc(refer)}</textarea>
        <span class="field-hint">Una fuente por línea. Separa el título y la URL con |.</span>
      </label>
      <div class="editor-actions">
        <button class="button" type="submit" name="intent" value="publicado">${existing?.status === 'publicado' ? 'Actualizar publicación' : 'Publicar artículo'}</button>
        <button class="button button-outline" type="submit" name="intent" value="borrador" formnovalidate${existing?.status === 'publicado' ? ' data-unpublish' : ''}>${existing?.status === 'publicado' ? 'Retirar a borrador' : 'Guardar borrador'}</button>
        <button class="text-link" type="button" data-editor-preview>Vista previa</button>
      </div>
    </form>
    ${existing && (revisions.length || restoreAvailable) ? `<section class="page-section"><h2>Historial de revisiones</h2>
      <ul class="revision-list">${revisions.map((revision) => `<li><span>Revisión ${revision.revision} · ${esc(shortDate(revision.saved_at))} · ${esc(revision.status)}</span>
        ${revision.revision !== existing.revision ? `<a class="text-link" href="${href(action, { revision: revision.revision })}">Cargar esta revisión</a>` : '<span class="muted">Actual</span>'}</li>`).join('')}
        ${restoreAvailable ? `<li><span>Versión inicial del artículo</span><a class="text-link" href="${href(action, { revision: 0 })}">Cargar versión inicial</a></li>` : ''}</ul>
    </section>` : ''}
    <dialog class="quick-search editor-preview" id="editor-preview" aria-labelledby="editor-preview-title">
      <div class="dialog-heading"><h2 id="editor-preview-title">Vista previa</h2>
      <form method="dialog"><button class="icon-button" aria-label="Cerrar vista previa">${icon('close')}</button></form></div>
      <div data-preview-content aria-live="polite"></div>
    </dialog>
  </div>`;
}

export function editorPreview(title, summary, text) {
  const { html } = renderMarkdown(text);
  return `<h2>${esc(title || 'Artículo sin título')}</h2>${summary ? `<p class="article-deck">${esc(summary)}</p>` : ''}<div class="reading-body">${html || '<p>Escribe el texto del artículo para verlo aquí.</p>'}</div>`;
}
