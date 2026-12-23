/**
 * Builds the website's Changelog page, site/changelog/index.html, from
 * CHANGELOG.md. The app's new-version alert links to it (UpdateBanner.svelte).
 * The page is committed and deployed as it is, like the Guide.
 *
 * Run `npm run changelog` after changing CHANGELOG.md. The build stops
 * (vite.config.ts), and tests/changelog.test.ts fails, when the page is out of
 * date, so a deploy never offers a version its Changelog doesn't have.
 *
 * It reads only the Markdown CHANGELOG.md uses: `##` and `###` headings,
 * paragraphs, `-` lists, **bold**, `code` and links. Anything else stops it,
 * naming the line, rather than show it raw.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, esc, foot, head, load } from './guide.mjs';

/** A version's heading: "## 1.29.0 — 2026-12-16 · Short days in titles", the title optional. */
const VERSION = /^## (\d+\.\d+\.\d+) — (\d{4}-\d{2}-\d{2})(?: · (.+))?$/;
/** Markdown this doesn't read: nested or numbered lists, tables, quotes, images, rules, code blocks and other headings. */
const UNREAD = /^(\s+[-*] |\d+\. |\||>|!\[|\* |---|```|#)/;

/** A line's words: code first, so nothing inside it is read as Markdown. */
function inline(text) {
  return text
    .split(/(`[^`]+`)/)
    .map((part) =>
      /^`[^`]+`$/.test(part)
        ? `<code>${esc(part.slice(1, -1))}</code>`
        : esc(part)
            .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'),
    )
    .join('');
}

/** "2026-12-16" as "December 16, 2026". */
function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

/** The versions in a changelog as HTML; what comes before the first (its title and notes for developers) is left out. */
export function render(markdown) {
  const out = [];
  /** The lines of the paragraph or list item being read. */
  let words = [];
  let kind = null;
  let inList = false;
  let started = false;

  const finish = () => {
    if (kind) out.push(`<${kind}>${inline(words.join(' '))}</${kind}>`);
    kind = null;
    words = [];
  };
  const endList = () => {
    finish();
    if (inList) out.push('</ul>');
    inList = false;
  };

  for (const line of markdown.split('\n')) {
    const version = line.match(VERSION);
    if (version) {
      endList();
      started = true;
      const [, number, date, title] = version;
      out.push(`<h2 id="v${number}">${number}${title ? ` · ${inline(title)}` : ''}</h2>`, `<p class="updated">${longDate(date)}</p>`);
    } else if (!started || /^<a id="v[\d.]+"><\/a>$/.test(line)) {
      continue; // each version's anchor is on its heading
    } else if (!line.trim()) {
      finish();
    } else if (line.startsWith('### ')) {
      endList();
      out.push(`<h3>${inline(line.slice(4))}</h3>`);
    } else if (line.startsWith('- ')) {
      finish();
      if (!inList) out.push('<ul>');
      inList = true;
      kind = 'li';
      words = [line.slice(2).trim()];
    } else if (UNREAD.test(line)) {
      throw new Error(`CHANGELOG.md: this line can't be shown on the Changelog page: ${line}`);
    } else {
      if (!kind) {
        endList();
        kind = 'p';
      }
      words.push(line.trim());
    }
  }
  endList();
  return out.join('\n');
}

/** The whole page. */
export function changelogPage(root = ROOT) {
  const site = load(root);
  return `${head(site, {
    title: 'Changelog — My Tasks',
    description: 'What changed in each version of My Tasks, newest first.',
    path: '/changelog/',
  })}
<!-- Made from CHANGELOG.md by scripts/changelog.mjs: change that file, then run npm run changelog. -->
<main class="page">
<h1>Changelog</h1>
<p>What changed in each version of My Tasks, newest first. Your tasks are kept in your own GitHub account, in a storage area GitHub calls a gist, encrypted with your passphrase. What’s planned is on the <a href="/roadmap/">Roadmap</a>.</p>
${render(readFileSync(join(root, 'CHANGELOG.md'), 'utf8'))}
</main>
${foot(site, [])}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = join(ROOT, 'site/changelog/index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, changelogPage());
  console.log('wrote site/changelog/index.html');
}
