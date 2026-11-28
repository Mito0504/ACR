import GithubSlugger from "github-slugger";
import { Marked, type Tokens } from "marked";
import type { Catalog } from "./catalog";
import { artistHref, techniqueLabel, workHref } from "./catalog";
import type { TocEntry } from "./types";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

/** Solo enlaces http(s), relativos o anclas: nada de javascript: ni data:. */
function safeHref(href: string) {
  const h = href.trim();
  if (/^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(h)) return h;
  return "#";
}

const EMBED = /^\{\{obra:([a-z0-9-]+)\}\}$/gm;

/**
 * Markdown del panel a HTML. El HTML crudo se escapa (lo escribe solo el
 * administrador, pero el render no debe confiar en ello). Los encabezados
 * reciben identificadores estables para el índice; `{{obra:id}}` en su propia
 * línea inserta la ficha de una obra del catálogo.
 */
export function renderArticle(markdown: string, catalog: Catalog): { html: string; toc: TocEntry[] } {
  const slugger = new GithubSlugger();
  const toc: TocEntry[] = [];
  const embeds: string[] = [];
  const source = markdown.replace(EMBED, (_, id: string) => `\n\n@@OBRA${embeds.push(id) - 1}@@\n\n`);

  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      html(token: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(token.text);
      },
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        const depth = Math.min(Math.max(token.depth, 2), 4);
        const id = slugger.slug(token.text.replace(/[*_`]/g, ""));
        if (depth <= 3) toc.push({ id, text: token.text.replace(/[*_`]/g, ""), depth });
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
      blockquote(this: { parser: { parse: (t: Tokens.Generic[]) => string } }, token: Tokens.Blockquote) {
        return `<blockquote class="wiki-quote">${this.parser.parse(token.tokens)}</blockquote>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Link) {
        const href = safeHref(token.href);
        const external = /^https?:\/\//i.test(href);
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";
        return `<a href="${escapeHtml(href)}"${title}${external ? ' rel="noopener noreferrer" target="_blank"' : ""}>${this.parser.parseInline(token.tokens)}</a>`;
      },
      image(token: Tokens.Image) {
        const src = safeHref(token.href);
        const caption = token.title ? `<figcaption>${escapeHtml(token.title)}</figcaption>` : "";
        return `<figure class="article-figure"><img src="${escapeHtml(src)}" alt="${escapeHtml(token.text)}" loading="lazy" decoding="async">${caption}</figure>`;
      },
    },
  });

  let html = marked.parse(source, { async: false }) as string;
  // Una imagen sola en su párrafo es una figura, no texto en línea.
  html = html.replace(/<p>(<figure class="article-figure">[\s\S]*?<\/figure>)<\/p>/g, "$1");
  html = html.replace(/<p>@@OBRA(\d+)@@<\/p>/g, (_, i: string) => workEmbed(catalog, embeds[Number(i)]));
  return { html, toc };
}

function workEmbed(catalog: Catalog, id: string) {
  const work = catalog.work(id);
  if (!work) return `<p class="embed-missing">[Obra no encontrada: ${escapeHtml(id)}]</p>`;
  const authors = work.artists
    .map((a) => catalog.artist(a))
    .filter(Boolean)
    .map((a) => `<a href="${artistHref(a!.id)}">${escapeHtml(a!.name)}</a>`)
    .join(", ");
  const meta = [work.year, techniqueLabel(catalog, work.technique), work.dimensions].filter(Boolean).map((m) => escapeHtml(m!)).join(" · ");
  const img = work.image
    ? `<a href="${workHref(work)}" class="embed-frame"><img src="${escapeHtml(work.image.url)}" alt="${escapeHtml(work.image.alt)}" loading="lazy" decoding="async"></a>`
    : "";
  return `<figure class="work-embed">${img}<figcaption><a href="${workHref(work)}" class="embed-title">${escapeHtml(work.title)}</a><span class="embed-author">${authors}</span><span class="embed-meta">${meta}</span></figcaption></figure>`;
}

/** Tiempo de lectura aproximado (220 palabras por minuto). */
export function readingMinutes(markdown: string) {
  const words = markdown.replace(/[#>*_`\[\]()!-]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
