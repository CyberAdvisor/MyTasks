import { execSync } from 'node:child_process';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import { changelogPage } from './scripts/changelog.mjs';
import { CSP } from './src/lib/csp';
import { formatVersion, stampVersion } from './src/lib/versionLabel';

/** The version in package.json, shown in the app (src/lib/version.ts) and the website's footer. */
const version: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

/** The short commit id being built, or "unknown" when git is not available. */
function commit(): string {
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

/**
 * Put the Content Security Policy (src/lib/csp.ts) in the built page, right
 * after the charset and before any script. Builds only: the dev server needs
 * its own live-reload connection.
 */
function contentSecurityPolicy(): Plugin {
  const charset = '<meta charset="UTF-8" />';
  return {
    name: 'mytasks-csp',
    apply: 'build',
    transformIndexHtml(html) {
      if (!html.includes(charset)) throw new Error('index.html: charset tag not found for the CSP');
      return html.replace(charset, `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
  };
}

/**
 * The website (site/) is served at the root of mytasks.fyi and the app at
 * /app/ (design doc NFR-13). The build writes the app to dist/app/ and copies
 * the website into dist/ around it, so one GitHub Pages deploy serves both.
 * Each website page's footer then gets this build's version label, the same
 * one the app shows, so a page shows which deploy it came from.
 */
function website(): Plugin {
  return {
    name: 'mytasks-website',
    apply: 'build',
    buildStart() {
      // The new-version alert links to the Changelog page, so it must have this version.
      if (readFileSync('site/changelog/index.html', 'utf8') !== changelogPage()) {
        throw new Error('site/changelog/index.html is out of date with CHANGELOG.md: run npm run changelog');
      }
      const today = readFileSync('docs/images/today.png');
      if (!today.equals(readFileSync('site/assets/shots/desktop-light.png'))) {
        throw new Error('The README and website show different Today screenshots. Refresh both with npm run screenshots.');
      }
      rmSync('dist', { recursive: true, force: true });
    },
    closeBundle() {
      cpSync('site', 'dist', { recursive: true });
      const label = formatVersion(version, commit());
      const pages = readdirSync('site', { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.html'));
      for (const page of pages) {
        const file = `dist/${page}`;
        writeFileSync(file, stampVersion(readFileSync(file, 'utf8'), label, `site/${page}`));
      }
    },
  };
}

// Vite configuration for the My Tasks PWA.
export default defineConfig({
  base: '/app/',
  build: { outDir: 'dist/app' },
  plugins: [
    svelte(),
    contentSecurityPolicy(),
    website(),
    // Install and offline (FR-0.1, NFR-1, NFR-8): the web app manifest, the
    // icons and a service worker that precaches the whole app.
    VitePWA({
      // An update waits for the user's Restart (src/lib/pwa/update.svelte.ts).
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'My Tasks',
        short_name: 'My Tasks',
        description: 'Plan. Do. Succeed. A free, open-source task manager.',
        display: 'standalone',
        start_url: '/app/',
        scope: '/app/',
        id: '/app/',
        // The sidebar grey; the page itself switches it for dark mode (src/lib/theme.ts).
        theme_color: '#f2f2f4',
        background_color: '#ffffff',
      },
      // Icons are made at build time from the logo (pwa-assets.config.ts).
      pwaAssets: { config: true, overrideManifestIcons: true, injectThemeColor: false },
      workbox: {
        // The manifest is added by the plugin itself; listing it here too breaks the precache.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        // Only the app's own files are cached. Requests to GitHub
        // (api.github.com, gist.githubusercontent.com) are never handled by
        // the service worker: no runtime caching is configured for them.
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  // Under Vitest, resolve Svelte's browser build so tests can mount components.
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_COMMIT__: JSON.stringify(commit()),
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    // Let tests read tokens.css (theme.test.ts checks its contrast).
    css: { include: [/tokens\.css/] },
  },
});
