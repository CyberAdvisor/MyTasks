/**
 * The Content Security Policy (NFR-11). The build puts it in a <meta> tag in
 * index.html (vite.config.ts), so the policy holds wherever the files are
 * hosted, including a copy on GitHub Pages, which cannot send headers.
 *
 * - Scripts come only from the app itself: no inline scripts, no `eval`.
 * - The only connections outside the app go to the user's gist (NFR-10).
 * - Inline style attributes are allowed; several components set them.
 *
 * A meta tag cannot carry `frame-ancestors` or violation reports; on
 * Cloudflare, site/_headers adds `frame-ancestors 'none'`.
 */

/** The hosts outside the app that it may connect to: GitHub's gist API. */
export const GITHUB_HOSTS = ['https://api.github.com', 'https://gist.githubusercontent.com'] as const;

const DIRECTIVES: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': ["'self'"],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'"],
  'connect-src': ["'self'", ...GITHUB_HOSTS],
  'manifest-src': ["'self'"],
  'worker-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
};

/** The policy, as the content of the meta tag. */
export const CSP = Object.entries(DIRECTIVES)
  .map(([name, sources]) => `${name} ${sources.join(' ')}`)
  .join('; ');

/**
 * The website's page-view counter (GoatCounter). Each website page loads the
 * site's own copy of GoatCounter's script (site/assets/count.js), which sends
 * the view to `${COUNTER_HOST}/count`, with sendBeacon or, failing that, an
 * image. It sets no cookies; the app has no counter.
 */
export const COUNTER_HOST = 'https://mytasksfyi.goatcounter.com';

/**
 * The website's policy (site/, the pages around the app). Stricter than the
 * app's: its own scripts and styles only, no inline styles, and no
 * connections at all. Nothing from another site runs on the website: it shares
 * the app's origin, and so its storage (the token, the keys and the tasks).
 * The one exception is the counter: it may send to, and show an image from,
 * COUNTER_HOST; its script is the site's own copy.
 * Each page carries it in a meta tag; tests/website.test.ts checks every page.
 */
const SITE_DIRECTIVES: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  'img-src': ["'self'", COUNTER_HOST],
  'connect-src': [COUNTER_HOST],
  'object-src': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
};

/** The website's policy, as the content of the meta tag. */
export const SITE_CSP = Object.entries(SITE_DIRECTIVES)
  .map(([name, sources]) => `${name} ${sources.join(' ')}`)
  .join('; ');
