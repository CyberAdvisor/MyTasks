/**
 * The logo (FR-V.5): a white tick box, shaped like the app's checkbox, with a
 * white check in it, on a blue tile. public/favicon.svg is the only drawing: every app icon is
 * made from it, the app shows it as an image (Logo.svelte), and so does
 * every page of the website, with no trace of the earlier logos.
 */
import { describe, expect, it } from 'vitest';
import { ICON_FILL } from '../pwa-assets.config';
import favicon from '../public/favicon.svg?raw';
import tokens from '../src/tokens.css?raw';
import logo from '../src/components/Logo.svelte?raw';

/** Every page of the website, by path. */
const pages = import.meta.glob<string>('../site/**/*.html', { query: '?raw', import: 'default', eager: true });
/** The earlier logos' colours: the fist on navy, the teal MT monogram, the coral monogram and the blue placeholder. */
const OLD = /0b1240|26338a|2b1fa6|ffcc00|0f5b52|cfefe8|17776b|e6f7f3|712b13|f5c4b3|993c1d|faece7|2f6fdb/i;

describe('logo', () => {
  it('the icon file draws the tick box and check in the logo colours, one version for both appearances', () => {
    for (const colour of ['#2F5DA8', '#FFFFFF']) expect(favicon).toContain(colour);
    expect(favicon).not.toContain('prefers-color-scheme');
    expect(favicon).not.toMatch(OLD);
  });

  it('stays small enough to load quickly', () => {
    expect(favicon.length).toBeLessThan(32_000);
  });

  it('icons drawn on a full square are filled with the tile blue', () => {
    expect(ICON_FILL).toBe('#2F5DA8');
  });

  it('the app shows the icon file itself, and keeps no logo colour tokens', () => {
    expect(logo).toContain('favicon.svg');
    expect(logo).toContain('alt="My Tasks logo"');
    expect(tokens).not.toContain('--logo-');
    expect(logo).not.toMatch(OLD);
  });

  it('every website page shows the logo from the icon file', () => {
    const withLogo = Object.entries(pages).filter(([, html]) => html.includes('class="brand"'));
    expect(withLogo.length).toBeGreaterThan(0);
    for (const [path, html] of withLogo) {
      expect(html, path).toContain('<a class="brand" href="/"><img src="/app/favicon.svg" width="30" height="30" alt="">');
      expect(html, path).not.toMatch(OLD);
    }
  });
});
