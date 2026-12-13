// Builds the blog into dist/ after `vite build`: /blog, /blog/<slug>, sitemap.xml and robots.txt.
// Plain HTML pages, so search engines and AI assistants can read them without running any script.
//
// One post = one folder in blog/posts/<slug>/ with index.md, hero.jpg (1200x630) and its pictures.
// A live demo goes between <!-- demo:NAME --> and <!-- /demo -->. What stands between them is the
// picture version for readers without scripts; the page shows blog/demos/NAME.html instead.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import { createHighlighter } from 'shiki';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'blog'), OUT = join(ROOT, 'dist');
const SITE = 'https://kodeui.com', REPO = 'https://github.com/furqan4545/kodeui';
const AUTHOR = { name: 'Ali Furqan', url: 'https://github.com/furqan4545' };
const read = (...p) => readFileSync(join(...p), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const human = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z0-9#]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function frontmatter(raw, file) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no frontmatter`);
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].startsWith('[') ? JSON.parse(kv[2]) : kv[2].replace(/^"(.*)"$/, '$1');
  }
  for (const k of ['title', 'description', 'date']) if (!data[k]) throw new Error(`${file}: "${k}" is missing`);
  return { data, body: m[2] };
}

/** Width and height from a WebP or PNG header, so the page never jumps while pictures load. */
function size(file) {
  const b = readFileSync(file);
  if (b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  throw new Error(`${file}: use .webp or .png`);
}

const LANGS = ['tsx', 'html', 'css', 'bash', 'text'];
const shiki = await createHighlighter({ themes: ['vitesse-dark'], langs: LANGS.filter((l) => l !== 'text') });

/** Straight quotes become curly ones, but never inside code or tags. */
const curly = (html) => html.split(/(<pre[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>|<[^>]+>)/).map((part, i) => i % 2 ? part : part
  .replace(/(^|[\s(])(?:"|&quot;)/g, '$1“').replace(/"|&quot;/g, '”')
  .replace(/(^|[\s(])(?:'|&#39;)/g, '$1‘').replace(/'|&#39;/g, '’')).join('');

function render(body, slug, dir) {
  const toc = [];
  const md = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens), id = slugify(html);
        if (depth === 2) toc.push({ id, html });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const out = /^https?:/.test(href) && !href.startsWith(SITE);
        return `<a href="${esc(href)}"${out ? ' rel="noopener"' : ''}>${this.parser.parseInline(tokens)}</a>`;
      },
      code({ text, lang }) {
        const l = LANGS.includes(lang) ? lang : 'text';
        const code = l === 'text'
          ? `<pre class="plain" tabindex="0"><code>${esc(text)}</code></pre>`
          : shiki.codeToHtml(text, { lang: l, theme: 'vitesse-dark', colorReplacements: { '#758575dd': '#93a699', '#666666': '#93a699', '#4d9375': '#5fb08d' } });
        return `<div class="code"><button class="copy" type="button" hidden>Copy</button>${code}</div>\n`;
      },
      table(t) {
        const row = (cells, tag) => `<tr>${cells.map((c) => `<${tag}${tag === 'th' ? ' scope="col"' : ''}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
        return `<div class="table" tabindex="0" role="region" aria-label="Table: ${t.header.map((c) => esc(c.text)).join(', ')}"><table><thead>${row(t.header, 'th')}</thead><tbody>${t.rows.map((r) => row(r, 'td')).join('')}</tbody></table></div>\n`;
      },
    },
  });
  let html = md.parse(body);
  // pictures: the right path and size, for markdown and for <img> written by hand
  html = html.replace(/<img src="([\w.-]+)" alt="([^"]*)"\s*\/?>/g, (_, src, alt) => {
    const [w, h] = size(join(dir, src));
    return `<img src="/blog/${slug}/${src}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
  });
  // a picture alone in its paragraph becomes a figure; one made for the text column (under 1600 px) stays in it
  html = html.replace(/<p>(<img [^>]+ width="(\d+)"[^>]*>)<\/p>/g, (_, img, w) => `<figure${w < 1600 ? ' class="in-text"' : ''}>${img}</figure>`);
  html = curly(html);
  const demos = [];
  html = html.replace(/<!-- demo:([\w-]+) -->([\s\S]*?)<!-- \/demo -->/g, (_, name, still) => {
    demos.push(name);
    return `${read(SRC, 'demos', `${name}.html`)}\n<noscript>${still}</noscript>`;
  });
  return { html, toc, demos };
}

const logo = (id) => `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><defs>
<radialGradient id="${id}b" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#F2FFF7"/><stop offset=".16" stop-color="#B6F7CF"/><stop offset=".42" stop-color="#5EE08A"/><stop offset=".72" stop-color="#25B9A6"/><stop offset="1" stop-color="#0B4A44"/></radialGradient>
<radialGradient id="${id}v" cx=".78" cy=".8" r=".62"><stop offset="0" stop-color="#9D8BF7" stop-opacity=".9"/><stop offset="1" stop-color="#9D8BF7" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}l" cx=".16" cy=".86" r=".5"><stop offset="0" stop-color="#4DA8FF" stop-opacity=".7"/><stop offset="1" stop-color="#4DA8FF" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}r"><stop offset=".78" stop-opacity="0"/><stop offset="1" stop-color="#021410" stop-opacity=".45"/></radialGradient>
<radialGradient id="${id}s"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${['b', 'v', 'l', 'r'].map((k) => `<circle cx="16" cy="16" r="15" fill="url(#${id}${k})"/>`).join('')}<ellipse cx="11.4" cy="9.2" rx="5.6" ry="3.4" transform="rotate(-32 11.4 9.2)" fill="url(#${id}s)"/></svg>`;

function page({ title, description, path, image, imageAlt, type = 'website', head = '', main, assets, scripts = [], here }) {
  const url = SITE + path;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0a120e">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="KodeUI">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title.replace(/ · KodeUI$/, ''))}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preload" href="${assets.inter}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${assets.fraunces}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets.css}">
${head}</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="bar"><div class="wrap bar-in">
  <a class="brand" href="/" aria-label="KodeUI home">${logo('h')}<span>kodeui</span></a>
  <nav aria-label="Main">
    <a href="/">Components</a>
    <a href="/blog"${here === 'blog' ? ' aria-current="page"' : ''}>Blog</a>
    <a href="${REPO}" rel="noopener">GitHub</a>
  </nav>
</div></header>
<main id="main">
${main}
</main>
<footer class="foot"><div class="wrap foot-in">
  <p>KodeUI is free and open source (MIT).</p>
  <p><a href="/#/install">Install</a> <a href="/blog">Blog</a> <a href="${REPO}/issues" rel="noopener">Questions and fixes</a></p>
</div></footer>
${scripts.map((s) => `<script src="${s}" defer></script>`).join('\n')}
</body>
</html>
`;
}

// ---------------------------------------------------------------- assets, named by their content
rmSync(join(OUT, 'blog'), { recursive: true, force: true });
mkdirSync(join(OUT, 'blog', 'assets'), { recursive: true });
const put = (name, ext, data) => {
  const file = `/blog/assets/${name}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}.${ext}`;
  writeFileSync(join(OUT, file), data);
  return file;
};
const font = (pkg, file) => readFileSync(join(ROOT, 'node_modules', '@fontsource-variable', pkg, 'files', file));
const assets = {
  inter: put('inter', 'woff2', font('inter', 'inter-latin-wght-normal.woff2')),
  fraunces: put('fraunces', 'woff2', font('fraunces', 'fraunces-latin-wght-normal.woff2')),
};
assets.css = put('blog', 'css', read(ROOT, 'src/brand/tokens.css')
  + `@font-face{font-family:'Inter Variable';src:url(${assets.inter}) format('woff2');font-weight:100 900;font-display:swap}`
  + `@font-face{font-family:'Fraunces Variable';src:url(${assets.fraunces}) format('woff2');font-weight:100 900;font-display:swap}\n`
  + read(SRC, 'blog.css'));
assets.js = put('blog', 'js', read(SRC, 'blog.js'));

// ---------------------------------------------------------------- posts
const posts = readdirSync(join(SRC, 'posts'), { withFileTypes: true }).filter((d) => d.isDirectory()).map(({ name: slug }) => {
  const dir = join(SRC, 'posts', slug);
  const { data, body } = frontmatter(read(dir, 'index.md'), `blog/posts/${slug}/index.md`);
  if (!existsSync(join(dir, 'hero.jpg'))) throw new Error(`blog/posts/${slug}: hero.jpg is missing`);
  const words = body.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>|!\[[^\]]*\]\([^)]*\)|\]\([^)]*\)/g, ' ').split(/\s+/).filter((w) => /\w/.test(w)).length;
  return { slug, dir, ...data, body, words, minutes: Math.max(1, Math.round(words / 220)), path: `/blog/${slug}` };
}).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

const person = { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url };
const org = { '@type': 'Organization', name: 'KodeUI', url: `${SITE}/`, logo: `${SITE}/favicon.svg`, sameAs: [REPO] };
const ld = (graph) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>\n`;

for (const p of posts) {
  const { html, toc, demos } = render(p.body, p.slug, p.dir);
  const to = join(OUT, 'blog', p.slug);
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(p.dir)) if (/\.(webp|png|jpg)$/.test(f)) copyFileSync(join(p.dir, f), join(to, f));
  const updated = p.lastUpdated && p.lastUpdated !== p.date ? p.lastUpdated : null;
  const scripts = [assets.js, ...demos.map((d) => put(d, 'js', read(SRC, 'demos', `${d}.js`)))];
  writeFileSync(join(OUT, 'blog', `${p.slug}.html`), page({
    title: `${p.title} · KodeUI`, description: p.description, path: p.path, type: 'article', here: 'blog', assets, scripts,
    image: `${p.path}/hero.jpg`, imageAlt: p.og_image_alt ?? p.title,
    head: `<meta property="article:published_time" content="${p.date}">\n${updated ? `<meta property="article:modified_time" content="${updated}">\n` : ''}` + ld([
      { '@type': 'BlogPosting', headline: p.title, description: p.description, image: `${SITE}${p.path}/hero.jpg`, datePublished: p.date, dateModified: updated ?? p.date, author: person, publisher: org, mainEntityOfPage: SITE + p.path, inLanguage: 'en', wordCount: p.words, keywords: (p.tags ?? []).join(', ') },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE}/blog` }, { '@type': 'ListItem', position: 2, name: p.title, item: SITE + p.path }] },
    ]),
    main: `<article class="post">
<header class="wrap post-head">
  <p class="crumb"><a href="/blog">Blog</a></p>
  <h1>${esc(p.title)}</h1>
  <p class="meta">By <a href="${AUTHOR.url}" rel="author noopener">${AUTHOR.name}</a> · <time datetime="${p.date}">${human(p.date)}</time>${updated ? ` · Updated <time datetime="${updated}">${human(updated)}</time>` : ''} · ${p.minutes} min read</p>
</header>
<div class="wrap post-in">
<nav class="toc" aria-label="On this page"><ol>${toc.map((t) => `<li><a href="#${t.id}">${t.html}</a></li>`).join('')}</ol></nav>
<div class="prose">
${html}
</div>
</div>
</article>`,
  }));
}

// ---------------------------------------------------------------- the blog page
const [first, ...rest] = posts;
const blurb = 'Design fixes for app builders. Each one starts with an ugly screen and repairs it in front of you, with the code.';
writeFileSync(join(OUT, 'blog.html'), page({
  title: 'Design blog: fix the screens in your app · KodeUI', description: blurb, path: '/blog', here: 'blog', assets, scripts: [assets.js],
  image: `${first.path}/hero.jpg`, imageAlt: first.og_image_alt ?? first.title,
  head: ld([{ '@type': 'Blog', name: 'KodeUI blog', url: `${SITE}/blog`, description: blurb, publisher: org, blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: SITE + p.path, datePublished: p.date, author: person })) }]),
  main: `<header class="wrap blog-head">
  <h1>Fix the screens in your app.</h1>
  <p class="lead">${blurb}</p>
</header>
<section class="wrap posts" aria-label="Articles">
  <article class="card card-first">
    <img src="${first.path}/hero.jpg" alt="" width="1200" height="630" fetchpriority="high">
    <div><h2><a href="${first.path}">${esc(first.title)}</a></h2><p>${esc(first.description)}</p><p class="meta"><time datetime="${first.date}">${human(first.date)}</time> · ${first.minutes} min read</p></div>
  </article>
${rest.map((p) => `  <article class="card">
    <img src="${p.path}/hero.jpg" alt="" width="1200" height="630" loading="lazy">
    <div><h2><a href="${p.path}">${esc(p.title)}</a></h2><p>${esc(p.description)}</p><p class="meta"><time datetime="${p.date}">${human(p.date)}</time> · ${p.minutes} min read</p></div>
  </article>`).join('\n')}
</section>`,
}));

// ---------------------------------------------------------------- for search engines
const last = posts.map((p) => p.lastUpdated ?? p.date).sort().at(-1);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc></url>
  <url><loc>${SITE}/blog</loc><lastmod>${last}</lastmod></url>
${posts.map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${p.lastUpdated ?? p.date}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`blog: ${posts.length} post${posts.length === 1 ? '' : 's'}\n${posts.map((p) => `  ${p.path} (${p.words} words)`).join('\n')}`);
