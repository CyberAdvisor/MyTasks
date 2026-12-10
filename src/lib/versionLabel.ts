/**
 * The version label, shared by the app (src/lib/version.ts) and the website's
 * footer, which the build fills in (vite.config.ts), so the two always match.
 */

/** "v0.2.0 (a1b2c3d)", or "v0.2.0" when the commit is unknown. */
export function formatVersion(version: string, commit: string): string {
  return commit === 'unknown' ? `v${version}` : `v${version} (${commit})`;
}

/** The website footer's placeholder for the version label (site/, every page). */
export const VERSION_MARK = '<!-- version -->';

/** A website page with its footer's placeholder replaced by the label; refuses a page without exactly one. */
export function stampVersion(html: string, label: string, page: string): string {
  if (html.split(VERSION_MARK).length !== 2) throw new Error(`${page}: needs one ${VERSION_MARK} in its footer`);
  return html.replace(VERSION_MARK, label);
}
