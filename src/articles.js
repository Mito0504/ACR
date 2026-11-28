import { Marked } from 'marked';
import seed from '../data/articles.json' with { type: 'json' };
import { artistById, workById } from './catalog.js';
import { esc, safeHref, slugify } from './html.js';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugLimit = 100;

export const validArticleSlug = (slug) => typeof slug === 'string' && slug.length <= slugLimit && slugPattern.test(slug);
export const baseArticles = seed.map((article) => ({ ...article, status: 'publicado', revision: 0 }));

function fromRow(row) {
  return {
    slug: row.slug, title: row.title, summary: row.summary, author: row.author,
    work: row.work_id || '', artist: row.artist_id || '', cover: row.cover_id || '',
    body: row.body, references: JSON.parse(row.references_json), status: row.status,
    updatedAt: row.updated_at, publishedAt: row.published_at, revision: row.revision
  };
}

export async function getArticles(db, drafts = false) {
  const articles = new Map(baseArticles.map((article) => [article.slug, article]));
  if (db) {
    const { results } = await db.prepare('SELECT * FROM editorial_articles').all();
    for (const row of results) articles.set(row.slug, fromRow(row));
  }
  const visible = [...articles.values()].filter((article) => drafts || article.status === 'publicado');
  return visible.sort((a, b) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt));
}

export async function getArticle(db, slug, drafts = false) {
  if (!validArticleSlug(slug)) return undefined;
  const row = db ? await db.prepare('SELECT * FROM editorial_articles WHERE slug = ?').bind(slug).first() : null;
  const article = row ? fromRow(row) : baseArticles.find((entry) => entry.slug === slug);
  return drafts || article?.status === 'publicado' ? article : undefined;
}

export function getArticleRevisions(db, slug) {
  return db.prepare(`SELECT revision, status, saved_at FROM editorial_revisions
    WHERE slug = ? ORDER BY revision DESC`).bind(slug).all();
}

export async function getArticleRevision(db, slug, revision) {
  if (revision === 0) return baseArticles.find((article) => article.slug === slug);
  const row = await db.prepare('SELECT snapshot FROM editorial_revisions WHERE slug = ? AND revision = ?').bind(slug, revision).first();
  return row ? JSON.parse(row.snapshot) : undefined;
}

export function checkArticle(form, existingSlug = '', complete = true) {
  const read = (key) => (form.get(key) ?? '').trim();
  const input = {
    title: read('title'), slug: existingSlug || read('slug'),
    author: read('author'), summary: read('summary'),
    work: read('work'), artist: read('artist'), cover: read('cover'),
    body: read('body'), referencesText: read('references'), references: []
  };
  const errors = [];
  const lengths = [
    ['title', 140, 'Escribe un título de hasta 140 caracteres.'],
    ['author', 100, 'Escribe una autoría de hasta 100 caracteres.'],
    ['summary', 330, 'Escribe un resumen de hasta 330 caracteres.'],
    ['body', 28000, 'Escribe un texto de hasta 28 000 caracteres.']
  ];
  for (const [field, max, message] of lengths) {
    if (input[field].length > max || (!input[field] && (complete || field === 'title'))) errors.push(message);
  }
  input.slug ||= slugify(input.title).slice(0, slugLimit).replace(/-+$/, '');
  if (!validArticleSlug(input.slug)) errors.push('El enlace debe tener hasta 100 caracteres y usar letras minúsculas, números o guiones.');
  if (Boolean(input.artist) === Boolean(input.work)) errors.push('Selecciona una obra o un artista para vincular el artículo.');
  if (input.work && !workById.has(input.work)) errors.push('Selecciona una obra del catálogo.');
  if (input.artist && !artistById.has(input.artist)) errors.push('Selecciona un artista del directorio.');
  if (input.cover && !workById.get(input.cover)?.image?.url) errors.push('Selecciona una obra con imagen para la portada.');

  const references = input.referencesText.split(/\r?\n/).filter((line) => line.trim());
  if (references.length > 20 || input.referencesText.length > 6000) errors.push('Incluye hasta 20 referencias en un máximo de 6000 caracteres.');
  for (const [index, line] of references.slice(0, 20).entries()) {
    const separator = line.indexOf('|');
    const label = line.slice(0, separator).trim();
    const url = separator >= 0 ? safeHref(line.slice(separator + 1).trim()) : '';
    if (!label || !/^https?:\/\//.test(url)) {
      errors.push(`La referencia ${index + 1} debe tener un título y una URL separados por |.`);
      continue;
    }
    input.references.push({ label, url });
  }
  return { errors, input };
}

export async function saveArticle(db, input, previous, status) {
  const now = new Date().toISOString();
  const { referencesText, ...fields } = input;
  const article = {
    ...fields, status, updatedAt: now,
    publishedAt: previous?.publishedAt ?? (status === 'publicado' ? now : null),
    revision: (previous?.revision ?? 0) + 1
  };
  const columns = 'slug, title, summary, author, work_id, artist_id, cover_id, body, references_json, status, updated_at, published_at, revision';
  const row = [
    article.slug, article.title, article.summary, article.author,
    article.work || null, article.artist || null, article.cover || null, article.body,
    JSON.stringify(article.references), status, now, article.publishedAt, article.revision
  ];
  const initial = db.prepare(`INSERT INTO editorial_articles (${columns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO NOTHING`).bind(...row);
  const save = previous?.revision ? db.prepare(`UPDATE editorial_articles SET title = ?, summary = ?, author = ?,
      work_id = ?, artist_id = ?, cover_id = ?, body = ?, references_json = ?, status = ?, updated_at = ?,
      published_at = ?, revision = ? WHERE slug = ? AND revision = ?`).bind(...row.slice(1), article.slug, previous.revision) : initial;

  // The history row is part of the same transaction, and follows only a successful write.
  const changed = db.prepare(`INSERT INTO editorial_revisions (slug, revision, status, saved_at, snapshot)
    SELECT ?, ?, ?, ?, ? WHERE changes() = 1`).bind(article.slug, article.revision, status, now, JSON.stringify(article));
  const [result] = await db.batch([save, changed]);
  return result.meta.changes === 1 ? article : null;
}

export function renderMarkdown(body) {
  const headings = [];
  const used = new Set();
  const markdown = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const level = Math.max(2, depth);
        const title = this.parser.parseInline(tokens, this.parser.textRenderer);
        const base = slugify(title) || 'seccion';
        let id = base;
        for (let count = 2; used.has(id); count += 1) id = `${base}-${count}`;
        used.add(id);
        const anchor = `texto-${id}`;
        if (level <= 3) headings.push({ id: anchor, title, level });
        return `<h${level} id="${anchor}">${this.parser.parseInline(tokens)}</h${level}>\n`;
      },
      html({ text }) {
        return esc(text);
      },
      link({ href, title, tokens }) {
        const url = safeHref(href);
        const label = this.parser.parseInline(tokens);
        return url ? `<a href="${esc(url)}"${title ? ` title="${esc(title)}"` : ''}>${label}</a>` : label;
      },
      image({ href, title, tokens }) {
        const url = safeHref(href);
        const alt = this.parser.parseInline(tokens, this.parser.textRenderer);
        return url && !url.startsWith('#') ? `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async"${title ? ` title="${esc(title)}"` : ''}>` : esc(alt);
      },
      table(token) {
        // Keep wide tables readable without forcing the page to scroll horizontally.
        const header = token.header.map((cell) => this.tablecell(cell)).join('');
        const rows = token.rows.map((row) => this.tablerow({ text: row.map((cell) => this.tablecell(cell)).join('') })).join('');
        return `<div class="article-table" tabindex="0" role="region" aria-label="Tabla de datos"><table><thead>${this.tablerow({ text: header })}</thead><tbody>${rows}</tbody></table></div>\n`;
      }
    }
  });
  return { html: markdown.parse(body), headings };
}

export const readingMinutes = (body) => Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 210));

export function markdownFile(article) {
  const { title, author, summary, work, artist, cover, slug } = article;
  const refs = article.references.map(({ label, url }) => `- [${label.replaceAll(']', '\\]')}](<${url}>)`);
  const metadata = JSON.stringify({ title, author, summary, work, artist, cover, slug }, null, 2);
  return `---\n${metadata}\n---\n\n# ${title}\n\n${article.body}\n${refs.length ? `\n## Referencias\n\n${refs.join('\n')}\n` : ''}`;
}
