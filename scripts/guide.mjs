/**
 * Builds the website's Guide (design doc, Section 2) from its sources:
 * guide/guide.json (the sections and articles, in order) and
 * guide/articles/<slug>.html (each article's body). It writes plain HTML into
 * site/guide/, which is committed and deployed as it is:
 *
 * - site/guide/index.html, the hub: search, the Get started band, a card per
 *   section, and the links to Troubleshooting, Ways to organize and the book;
 * - site/guide/<slug>/index.html, one page per article, with the shared
 *   header and footer (taken from site/index.html), a side list of the
 *   section's articles, On this page, Related, and Previous and Next;
 * - site/guide/guide-data.js, the search index and the map that forwards old
 *   one-page links (/guide/#token) to their new pages, read by
 *   site/assets/guide.js. A script file, not a fetch: the website's policy
 *   allows no connections;
 * - site/guide/all/index.html, where the one-page Guide was: a short page
 *   whose old links (/guide/all/#sharing) guide.js forwards the same way.
 *
 * Run `npm run guide` after changing a source. tests/guide.test.ts fails when
 * site/guide/ is out of date with them (`buildGuide()` is the same function).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Escapes text for HTML, attributes included. */
function esc(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** An article's plain text, for the search index. */
function plain(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&') // last, so "&amp;lt;" stays "&lt;"
    .replace(/\s+/g, ' ')
    .trim();
}

/** The text between two markers, inclusive. */
function block(html, start, end) {
  const i = html.indexOf(start);
  if (i < 0) throw new Error(`guide: "${start}" not found`);
  return html.slice(i, html.indexOf(end, i) + end.length);
}

/** An article's sections: each <h2 id> with its text, for On this page. */
function headings(body) {
  return [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)].map((m) => ({ id: m[1], text: m[2] }));
}

/** Reads the sources and the shared parts of the site. */
function load(root) {
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const guide = JSON.parse(read('guide/guide.json'));
  const home = read('site/index.html');
  const sections = guide.sections.map((section) => ({
    ...section,
    articles: section.articles.map((a) => {
      const body = read(`guide/articles/${a.slug}.html`).trim();
      return { ...a, url: `/guide/${a.slug}/`, body, headings: headings(body) };
    }),
  }));
  return {
    sections,
    csp: home.match(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/)[0],
    header: block(home, '<!-- Shared header', '</header>'),
    footer: block(home, '<!-- Shared footer', '</footer>'),
    counter: home.match(/<img class="count" src="([^"?]+)\?p=/)[1],
    oldIds: guide.oldIds,
  };
}

/** The page's head, with its canonical address and share tags. */
function head(site, { title, description, path }) {
  const url = `https://mytasks.fyi${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${site.csp}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="My Tasks">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://mytasks.fyi/assets/shots/desktop-light.png">
<meta property="og:image:alt" content="My Tasks showing Today on a Mac">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/app/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
${site.header}
`;
}

/** The end of every Guide page: its page-view counter, the shared footer, then its scripts. */
function foot(site, path, scripts) {
  return `
<img class="count" src="${site.counter}?p=${path}" alt="" width="1" height="1">
${site.footer}
${scripts.map((src) => `<script src="${src}"></script>`).join('\n')}
</body>
</html>
`;
}

/** A list item linking to an article, marked when it's the page shown. */
function item(a, current) {
  return a === current
    ? `<li><a href="${a.url}" aria-current="page">${esc(a.title)}</a></li>`
    : `<li><a href="${a.url}">${esc(a.title)}</a></li>`;
}

/** The Troubleshooting article, linked from the hub and every side list. */
function troubleshooting(site) {
  return site.sections.find((s) => s.id === 'troubleshooting').articles[0];
}

/** The side list: the section's articles, then the other sections on the hub. */
function sideList(site, section, article) {
  const others = site.sections
    .filter((s) => s !== section && s.card !== false)
    .map((s) => `<li><a href="/guide/#${s.id}">${esc(s.name)}</a></li>`)
    .join('');
  const trouble = section.id === 'troubleshooting' ? '' : `<li><a href="${troubleshooting(site).url}">Troubleshooting</a></li>`;
  return `<p class="side-title">${esc(section.name)}</p>
<ul>${section.articles.map((a) => item(a, article)).join('')}</ul>
<p class="side-title">More</p>
<ul>${others}${trouble}</ul>`;
}

/** One article's page. */
function articlePage(site, section, article, prev, next) {
  const byslug = new Map(site.sections.flatMap((s) => s.articles).filter((a) => a.slug).map((a) => [a.slug, a]));
  const related = (article.related ?? []).map((slug) => {
    const a = byslug.get(slug);
    if (!a) throw new Error(`guide: ${article.slug} relates to unknown "${slug}"`);
    return `<li><a href="${a.url}">${esc(a.title)} ›</a></li>`;
  });
  const toc = article.headings.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('');
  const side = sideList(site, section, article);
  return `${head(site, { title: `${article.title} — My Tasks Guide`, description: article.summary, path: article.url })}
<main class="guide-page wrap">
<details class="guide-side-phone"><summary>In this section: ${esc(section.name)}</summary>
${side}
</details>
<div class="guide-layout">
<nav class="guide-side" aria-label="Guide">
${side}
</nav>
<article class="guide-article">
<p class="crumbs"><a href="/guide/">Guide</a> › ${esc(section.name)}</p>
<h1>${esc(article.title)}</h1>
<p class="lede">${esc(article.summary)}</p>
<div class="toc"><strong>On this page</strong><ol>${toc}</ol></div>
${article.body}
${related.length ? `<div class="related"><p class="side-title">Related</p><ul>${related.join('')}</ul></div>` : ''}
<nav class="prevnext" aria-label="Previous and next">${prev ? `<a rel="prev" href="${prev.url}">‹ ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a rel="next" href="${next.url}">${esc(next.title)} ›</a>` : ''}</nav>
</article>
</div>
</main>
${foot(site, article.url, ['/assets/guide.js'])}`;
}

/** The hub, /guide/. */
function hubPage(site) {
  const [start, ...rest] = site.sections;
  const steps = start.articles.map((a) => `<li><a href="${a.url}">${esc(a.title)}</a></li>`).join('');
  const cards = rest
    .filter((s) => s.card !== false)
    .map(
      (s) => `<section class="card" id="${s.id}">
<h2>${esc(s.name)}</h2>
<p>${esc(s.summary)}</p>
<ul>${s.articles.map((a) => `<li><a href="${a.url}">${esc(a.title)}</a></li>`).join('')}</ul>
</section>`,
    )
    .join('\n');
  return `${head(site, {
    title: 'Guide — My Tasks',
    description:
      'How to set up My Tasks, connect your devices, and use its lists, projects, repeating tasks, tags, calendar events and sync day to day.',
    path: '/guide/',
  })}
<main class="guide-hub wrap">
<h1>Guide</h1>
<p class="lede">Everything you need to set up My Tasks and use it day to day, a short page at a time.</p>
<form class="guide-search" role="search">
<label for="guide-search">Search the Guide</label>
<input id="guide-search" type="search" autocomplete="off" placeholder="Try “repeat”, “token” or “priority”">
<ul id="guide-results" class="guide-results" hidden></ul>
<p id="guide-none" class="guide-none" hidden>No articles match. Try fewer or different words.</p>
</form>
<section class="start" id="${start.id}">
<div><h2>New here? Start in four steps</h2><p>${esc(start.summary)}</p></div>
<ol>${steps}</ol>
</section>
<div class="cards">
${cards}
</div>
<div class="cards more">
<section class="card plain"><h2>Troubleshooting</h2><p>${esc(troubleshooting(site).summary)}</p><a href="${troubleshooting(site).url}">Fix a problem ›</a></section>
<section class="card plain"><h2>Ways to organize</h2><p>GTD, PARA and the Eisenhower matrix in My Tasks.</p><a href="/methods/">Read the ideas ›</a></section>
<section class="card plain"><h2>The book</h2><p>My Tasks, Your Way: a friendly tour, free.</p><a href="/book/">Read the book ›</a></section>
</div>
<p class="before">Before you start, please read the <a href="/limitations/">risks and limitations</a>.</p>
</main>
${foot(site, '/guide/', ['/guide/guide-data.js', '/assets/guide.js'])}`;
}

/** The search index and the old links' forwarding map, as a script file. */
function dataScript(site) {
  const articles = site.sections.flatMap((s) =>
    s.articles.map((a) => ({
      title: a.title,
      url: a.url,
      section: s.name,
      summary: a.summary ?? '',
      headings: (a.headings ?? []).map((h) => h.text),
      text: plain(a.body),
    })),
  );
  const forward = {};
  for (const a of site.sections.flatMap((s) => s.articles)) {
    for (const [old, id] of Object.entries(a.replaces ?? {})) forward[old] = a.url + (id ? `#${id}` : '');
  }
  return `// Made by scripts/guide.mjs from guide/: don't edit. Read by /assets/guide.js.
window.MYTASKS_GUIDE = ${JSON.stringify({ articles, forward }, null, 1)};
`;
}

/** Where the one-page Guide was, /guide/all/: its old links go to the articles. */
function movedPage(site) {
  return `${head(site, {
    title: 'The full Guide has moved — My Tasks',
    description: 'The one-page Guide is now a set of short articles. Old links to its sections open the article that replaced them.',
    path: '/guide/all/',
  })}
<main class="guide-hub wrap">
<h1>The full Guide has moved</h1>
<p class="lede">The one-page Guide is now a set of short articles, one for each task. A link to one of its sections opens the article that replaced it.</p>
<p><a href="/guide/">Open the Guide ›</a></p>
</main>
${foot(site, '/guide/all/', ['/guide/guide-data.js', '/assets/guide.js'])}`;
}

/** Every file the Guide's sources make, by path under site/. */
export function buildGuide(root = ROOT) {
  const site = load(root);
  const files = new Map([
    ['guide/index.html', hubPage(site)],
    ['guide/guide-data.js', dataScript(site)],
    ['guide/all/index.html', movedPage(site)],
  ]);
  const written = site.sections.flatMap((s) => s.articles.map((a) => ({ section: s, article: a })));
  written.forEach(({ section, article }, i) => {
    const prev = written[i - 1]?.article;
    const next = written[i + 1]?.article;
    files.set(`guide/${article.slug}/index.html`, articlePage(site, section, article, prev, next));
  });
  return files;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [path, text] of buildGuide()) {
    const file = join(ROOT, 'site', path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    console.log(`wrote site/${path}`);
  }
}
