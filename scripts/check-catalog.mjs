import assert from 'node:assert/strict';
import data from '../data/catalog.json' with { type: 'json' };
import { baseArticles, checkArticle, renderMarkdown } from '../src/articles.js';
import { validateCatalog } from './catalog-validation.mjs';

const { artists, works, shows } = validateCatalog(data);
assert(works.get('alegoria-del-cafe-y-el-banano')?.image?.url, 'La portada necesita la pintura de Aleardo Villa.');
const slugs = new Set();
for (const article of baseArticles) {
  const { references, ...fields } = article;
  const form = new URLSearchParams({
    ...fields,
    references: references.map(({ label, url }) => `${label} | ${url}`).join('\n')
  });
  const { errors } = checkArticle(form);
  assert.equal(errors.length, 0, `${article.slug}: ${errors.join(' ')}`);
  assert(!slugs.has(article.slug), `Enlace repetido en artículos: ${article.slug}`);
  assert(!Number.isNaN(new Date(article.publishedAt).valueOf()), `Fecha inválida en ${article.slug}`);
  assert(renderMarkdown(article.body).html.length);
  slugs.add(article.slug);
}
console.log(`${works.size} obras, ${artists.size} artistas, ${shows.size} exposiciones y ${slugs.size} artículos verificados.`);
