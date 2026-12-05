// App icons (FR-0.1), made at build time by vite-plugin-pwa from the logo.
// The logo is a white tick box with a check in it on a blue tile (design doc
// Part 5, FR-V.5); replacing
// public/favicon.svg replaces every icon.
import { defineConfig } from '@vite-pwa/assets-generator/config';

/** Icons drawn on a full square fill it with the logo tile's navy, not white. */
export const ICON_FILL = '#2F5DA8';
const fill = { resizeOptions: { background: ICON_FILL } };

export default defineConfig({
  preset: {
    transparent: { sizes: [64, 192, 512], favicons: [[48, 'favicon.ico']] },
    // Edge to edge: the system rounds or masks these icons itself, and the
    // default padding would show the tile's edge and cut the arm short.
    maskable: { sizes: [192, 512, 1024], padding: 0, ...fill },
    apple: { sizes: [180], padding: 0, ...fill },
  },
  images: ['public/favicon.svg'],
});
