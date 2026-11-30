/**
 * The website's Guide (design doc, Section 2), made by scripts/guide.mjs from
 * guide/: its pages in site/guide/ are up to date with their sources, every
 * article has a title and a one-line summary, the search index holds every
 * article, and every old one-page link (/guide/#token) forwards to a page and
 * section that exist. The pages' links, policy, head tags and sitemap entries
 * are checked with every other page in tests/website.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { buildGuide } from '../scripts/guide.mjs';
import guideJson from '../guide/guide.json';

/** An article in guide/guide.json: written (with a slug) or still pending. */
type Article = { title: string; slug?: string; summary?: string; pending?: string };
const guide = guideJson as unknown as { sections: { articles: Article[] }[] };

const built = buildGuide();
const files = import.meta.glob<string>('../site/guide/**/*', { query: '?raw', import: 'default', eager: true });
const site = (path: string) => files[`../site/${path}`];

/** The data file's object, as the page sees it. */
function data(): { articles: { title: string; url: string; text: string }[]; forward: Record<string, string> } {
  const text = built.get('guide/guide-data.js')!;
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

/** The file under site/ that a page's address serves. */
function fileFor(url: string): string {
  return url.slice(1).split('#')[0] + 'index.html';
}

describe('the Guide', () => {
  it.each([...built.keys()])('site/%s is up to date with guide/ (run npm run guide)', (path) => {
    expect(site(path)).toBe(built.get(path));
  });

  it('gives every article a title and a one-line summary, each slug once', () => {
    const articles = guide.sections.flatMap((s) => s.articles);
    const slugs = articles.flatMap((a) => (a.slug ? [a.slug] : []));
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const a of articles) {
      expect(a.title, JSON.stringify(a)).toBeTruthy();
      if (a.slug) expect(a.summary?.length ?? 0, a.slug).toBeGreaterThan(30);
    }
  });

  it('puts every article in the search index, the written ones with their text', () => {
    const index = data().articles;
    expect(index.map((a) => a.title)).toEqual(guide.sections.flatMap((s) => s.articles.map((a) => a.title)));
    for (const a of index.filter((a) => !a.url.startsWith('/guide/all/'))) expect(a.text.length, a.url).toBeGreaterThan(200);
  });

  it('forwards every old one-page link to a page and section that exist', () => {
    const { forward } = data();
    const old = site('guide/all/index.html');
    for (const [, id] of old.matchAll(/<h[23] id="([^"]+)"/g)) expect(forward, id).toHaveProperty(id);
    expect(forward.token).toBe('/guide/token-and-passphrase/#token');
    expect(forward.install).toBe('/guide/install/');
    for (const [id, url] of Object.entries(forward)) {
      const page = built.get(fileFor(url)) ?? site(fileFor(url));
      const hash = url.split('#')[1];
      if (hash) expect(page, `${id} → ${url}`).toContain(`id="${hash}"`);
    }
  });
});
