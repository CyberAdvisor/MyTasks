/**
 * The website's Changelog page, made from CHANGELOG.md by
 * scripts/changelog.mjs, and the new-version alert's link to it.
 */
import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it } from 'vitest';
import { changelogPage, render } from '../scripts/changelog.mjs';
import UpdateBanner from '../src/components/UpdateBanner.svelte';
import source from '../CHANGELOG.md?raw';
import page from '../site/changelog/index.html?raw';
import { version } from '../package.json';
import readme from '../README.md?raw';

it('shows the package version and changelog link below the README title', () => {
  const intro = readme.split(/\r?\n/).slice(1).filter(line => line.trim());
  expect(intro[0]).toBe(`**Current version ${version}**`);
  expect(intro[1]).toBe('[View changelog](CHANGELOG.md)');
});

describe('the Changelog page', () => {
  it('is up to date with CHANGELOG.md (run npm run changelog)', () => {
    expect(page).toBe(changelogPage());
  });

  it('lists every version, the current one first, each with its anchor', () => {
    const shown = [...page.matchAll(/<h2 id="v(\d+\.\d+\.\d+)">/g)].map((m) => m[1]);
    expect(shown).toEqual([...source.matchAll(/^## (\d+\.\d+\.\d+)/gm)].map((m) => m[1]));
    expect(shown[0]).toBe(version);
  });

  it('leaves no Markdown unread', () => {
    const text = page.slice(page.indexOf('<main'), page.indexOf('</main>')).replace(/<code>[^<]*<\/code>/g, '');
    expect(text).not.toMatch(/\*\*|\]\(|`|^\s*[-#] /m);
  });

  it('reads headings, lists, bold, code and links, and escapes the rest', () => {
    const html = render(
      ['# Changelog', 'For developers.', '<a id="v1.2.0"></a>', '', '## 1.2.0 — 2026-12-05 · Lists & more', '', 'Only <the> app.', '', '### Added', '', '- **Bold** and `a <b>`.', '- A [link](https://mytasks.fyi/guide/#a).', '  More of it.'].join('\n'),
    );
    expect(html).toBe(
      [
        '<h2 id="v1.2.0">1.2.0 · Lists &amp; more</h2>',
        '<p class="updated">December 5, 2026</p>',
        '<p>Only &lt;the&gt; app.</p>',
        '<h3>Added</h3>',
        '<ul>',
        '<li><strong>Bold</strong> and <code>a &lt;b&gt;</code>.</li>',
        '<li>A <a href="https://mytasks.fyi/guide/#a">link</a>. More of it.</li>',
        '</ul>',
      ].join('\n'),
    );
  });

  it('stops on Markdown it can’t show, naming the line', () => {
    expect(() => render('## 1.2.0 — 2026-12-05\n\n| a | b |')).toThrow('| a | b |');
  });
});

describe('the new-version alert', () => {
  it('links to what has changed, in a new tab, so the app stays open', () => {
    const target = document.createElement('div');
    const banner = mount(UpdateBanner, { target });
    flushSync();
    const a = target.querySelector('a')!;
    expect(a.textContent).toBe('Click here to see what has changed');
    expect(a.getAttribute('href')).toBe('https://mytasks.fyi/changelog/');
    expect(a.target).toBe('_blank');
    expect(target.querySelector('.restart')?.textContent).toBe('Restart');
    unmount(banner);
  });
});
