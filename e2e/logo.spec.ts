/**
 * The logo (FR-V.5): the app shows public/favicon.svg as an image, so it must
 * load under the app's security policy from the app's own address, and the
 * tab icon must be the same file. Its drawing and colours are covered by
 * tests/logo.test.ts.
 */
import { expect, test } from '@playwright/test';

test('the logo loads on Setup, and the tab icon is the same file', async ({ page, request }) => {
  await page.goto('/app/');
  const logo = page.getByRole('img', { name: 'My Tasks logo' });
  await expect(logo).toBeVisible();
  // A blocked or missing image has no natural size.
  await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  const src = await logo.evaluate((img: HTMLImageElement) => img.src);
  expect(new URL(src).pathname).toBe('/app/favicon.svg');

  const href = new URL((await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href'))!, page.url()).href;
  expect(href).toBe(src);
  expect(await (await request.get(href)).text()).toContain('#0B1240');
});
