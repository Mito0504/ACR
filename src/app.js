import {
  home, catalogPage, artistsPage, workPage, artistPage, timelinePage, exhibitionsPage,
  exhibitionPage, resourcesPage, aboutPage, searchPage, articleImage
} from './catalog-views.js';
import { articlesPage, articlePage, loginView, editorialIndex, editView, editorPreview } from './article-views.js';
import {
  baseArticles, getArticles, getArticle, getArticleRevisions, getArticleRevision, checkArticle, saveArticle, markdownFile
} from './articles.js';
import { artistById, workById, exhibitionById } from './catalog.js';
import { layout, pageIntro } from './html.js';
import { isEditor, localLoginEnabled, localLogin, makeCookie, getOrigin, sameOrigin } from './auth.js';

const security = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self';",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};

function send(body, type, status = 200, headers = {}) {
  return new Response(body, { status, headers: { ...security, 'Content-Type': type, 'Cache-Control': 'no-store', ...headers } });
}

const redirect = (path, headers) => send(null, 'text/plain; charset=utf-8', 303, { Location: path, ...headers });
const plain = (text, status) => send(text, 'text/plain; charset=utf-8', status);

function page(title, path, body, options = {}) {
  const { status = 200, ...rest } = options;
  return send(layout({ title, path, body, ...rest }), 'text/html; charset=utf-8', status);
}

function notFound(path) {
  return page('Página no encontrada', path, `<div class="wrap interior">${pageIntro({ label: 'Error 404', title: 'Página no encontrada', lead: 'El enlace no corresponde a una página del archivo.' })}<a class="button" href="/obras">Explorar obras</a></div>`, { status: 404, noindex: true });
}

const formLimit = 384 * 1024;

async function readForm(request) {
  const type = request.headers.get('content-type')?.split(';')[0];
  if (type !== 'application/x-www-form-urlencoded' || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  const chunks = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > formLimit) {
      await reader.cancel();
      return null;
    }
    chunks.push(decoder.decode(value, { stream: true }));
  }
  chunks.push(decoder.decode());
  return new URLSearchParams(chunks.join(''));
}

async function editorRoutes(request, env, editor, path, params, segments) {
  const db = env.DB;
  const sites = Boolean(env.SITES_ORIGIN);
  const local = localLoginEnabled(env);
  const render = (title, body, status) => page(title, path, body, { editor, noindex: true, status });
  const isPost = request.method === 'POST';
  if (isPost && !sameOrigin(request, env)) return plain('La solicitud debe enviarse desde arte.cr.', 403);
  if (path === '/editorial/acceso' && isPost && local) {
    const form = await readForm(request);
    const session = form && await localLogin(request, env, form.get('password') ?? '');
    if (session) return redirect('/editorial', { 'Set-Cookie': session });
    return render('Acceso editorial', loginView({ sites, local, error: 'La contraseña no es válida.' }), 401);
  }
  if (path === '/editorial/salir' && isPost && local) {
    return redirect('/editorial', { 'Set-Cookie': makeCookie(request, env, '', 0) });
  }
  if (!editor) {
    if (isPost) return plain('Acceso editorial requerido.', 403);
    return render('Acceso editorial', loginView({ local, sites }), request.headers.has('oai-authenticated-user-id') ? 403 : 200);
  }
  if (!db) return render('Panel editorial', '<div class="wrap interior"><h1>Panel editorial</h1><p>El almacenamiento editorial no está disponible.</p></div>', 503);
  if (path === '/editorial' && !isPost) {
    return render('Panel editorial', editorialIndex(await getArticles(db, true), local));
  }

  if (path === '/editorial/previsualizar' && isPost) {
    const form = await readForm(request);
    if (!form) return plain('El contenido de la vista previa es demasiado extenso.', 413);
    return send(editorPreview(
      (form.get('title') ?? '').slice(0, 140),
      (form.get('summary') ?? '').slice(0, 330),
      (form.get('body') ?? '').slice(0, 28000)
    ), 'text/html; charset=utf-8');
  }

  if (segments[1] === 'vista' && segments.length === 3 && !isPost) {
    const article = await getArticle(db, segments[2], true);
    if (!article) return notFound(path);
    return render(`Vista previa de ${article.title}`, articlePage(article, getOrigin(request, env), editor, true));
  }

  const editing = segments[1] === 'editar' && segments.length === 3;
  if (path !== '/editorial/nuevo' && !editing) return notFound(path);
  const existing = editing ? await getArticle(db, segments[2], true) : null;
  if (editing && !existing) return notFound(path);
  const revisions = existing?.revision ? (await getArticleRevisions(db, existing.slug)).results : [];
  const restoreAvailable = Boolean(existing?.revision && baseArticles.some(({ slug }) => existing.slug === slug));
  const edit = (value, options = {}, status) => render(
    existing ? 'Editar artículo' : 'Nuevo artículo',
    editView({ value, existing, revisions, restoreAvailable, ...options }),
    status
  );

  if (!isPost) {
    const work = workById.get(params.get('obra'))?.id ?? '';
    const artist = artistById.get(params.get('artista'))?.id ?? '';
    let value = existing ?? { work, artist: work ? '' : artist };
    let restoration = null;
    const revision = params.get('revision');
    if (existing && /^\d{1,10}$/.test(revision ?? '')) {
      const previous = await getArticleRevision(db, existing.slug, Number(revision));
      if (!previous) return notFound(path);
      value = previous;
      restoration = Number(revision);
    }
    return edit(value, { saved: params.get('guardado') === '1', restoration });
  }
  const form = await readForm(request);
  if (!form) return plain('El formulario no es válido o excede el tamaño permitido.', 413);
  const status = form.get('intent');
  const { input, errors } = checkArticle(form, existing?.slug, status !== 'borrador');
  if (status !== 'borrador' && status !== 'publicado') errors.push('Selecciona Guardar borrador o Publicar artículo.');
  if (errors.length) return edit(input, { errors }, 422);
  if (existing && String(existing.revision) !== form.get('revision')) {
    return edit(input, { errors: ['El artículo cambió desde que lo abriste. Revisa tu texto y compáralo con la versión guardada antes de volver a guardar.'] }, 409);
  }
  if (!existing && await getArticle(db, input.slug, true)) {
    return edit(input, { errors: ['Ya existe un artículo con ese enlace permanente. Elige otro enlace.'] }, 409);
  }
  const result = await saveArticle(db, input, existing, status);
  if (!result) return edit(input, { errors: ['Otro guardado se completó primero. Recarga el editor y revisa los cambios.'] }, 409);
  return redirect(`/editorial/editar/${result.slug}?guardado=1`);
}

export function makeApp(loadAsset) {
  return async function fetch(request, env = {}) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const segments = path.split('/').slice(1);
    const params = url.searchParams;
    if (!['GET', 'HEAD', 'POST'].includes(request.method)) return plain('Método no permitido.', 405);
    if (request.method !== 'POST') {
      const asset = await loadAsset(path, request);
      if (asset) return asset;
    }
    if (request.method === 'POST' && segments[0] !== 'editorial') return plain('Método no permitido.', 405);

    try {
      const editor = await isEditor(request, env);
      if (segments[0] === 'editorial') return await editorRoutes(request, env, editor, path, params, segments);
      const props = { editor };
      if (path === '/') {
        const articles = await getArticles(env.DB);
        return page('', path, home(articles), { ...props, className: 'home', preload: workById.get('alegoria-del-cafe-y-el-banano')?.image.url });
      }
      if (path === '/obras') return page('Obras', path, catalogPage(params), props);
      if (path === '/artistas') return page('Artistas', path, artistsPage(params), props);
      if (path === '/cronologia') return page('Cronología', path, timelinePage(params), props);
      if (path === '/exposiciones') return page('Exposiciones', path, exhibitionsPage(), props);
      if (path === '/recursos') return page('Recursos', path, resourcesPage(), props);
      if (path === '/sobre-el-proyecto') return page('Sobre el proyecto', path, aboutPage(), props);
      if (path === '/buscar') return page('Buscar en el archivo', path, searchPage(params, await getArticles(env.DB)), props);
      if (path === '/articulos') return page('Artículos', path, articlesPage(params, await getArticles(env.DB)), props);

      if (segments[0] === 'obra' && segments.length === 2) {
        const work = workById.get(segments[1]);
        if (work) return page(work.title, path, workPage(work, await getArticles(env.DB), editor), { ...props, description: work.description, preload: work.image?.url });
      }
      if (segments[0] === 'artistas' && segments.length === 2) {
        const artist = artistById.get(segments[1]);
        if (artist) return page(artist.name, path, artistPage(artist, await getArticles(env.DB), editor, params), { ...props, description: artist.bio });
      }
      if (segments[0] === 'exposiciones' && segments.length === 2) {
        const show = exhibitionById.get(segments[1]);
        if (show) return page(show.title, path, exhibitionPage(show), { ...props, description: show.summary });
      }
      if (segments[0] === 'articulo' && (segments.length === 2 || (segments.length === 3 && segments[2] === 'descargar'))) {
        const article = await getArticle(env.DB, segments[1]);
        if (article && segments[2] === 'descargar') {
          return send(markdownFile(article), 'text/markdown; charset=utf-8', 200, { 'Content-Disposition': `attachment; filename="${article.slug}.md"` });
        }
        if (article) return page(article.title, path, articlePage(article, getOrigin(request, env), editor), { ...props, description: article.summary, preload: articleImage(article)?.url });
      }
      return notFound(path);
    } catch (error) {
      console.error('Error al procesar', path, error);
      return page('Servicio no disponible', path,
        `<div class="wrap interior">${pageIntro({ label: 'Error del servicio', title: 'No se pudo cargar la página', lead: 'Vuelve a intentarlo en unos momentos.' })}<a class="button" href="/">Ir a inicio</a></div>`,
        { status: 503, noindex: true });
    }
  };
}
