/**
 * Go to a list in the installed app on a Mac (Section 8, FR-7.1k): Safari keeps
 * Cmd+number for itself, so Cmd+Opt+number goes to the lists, and Keyboard
 * Help lists only that. The tag filter chord is gone from Keyboard Help (FR-6.4).
 */
import { expect, test } from '@playwright/test';
import { connect } from './app';
import { fakeGitHub } from './fakeGitHub';

test('in the installed Mac app, Cmd+Opt+number goes to a list, and Keyboard Help lists it', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  // An installed app on a Mac: Mod is Cmd, and the full bindings apply.
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    Object.defineProperty(navigator, 'platform', { value: 'MacIntel' });
  });
  await fakeGitHub(context);
  const page = await context.newPage();
  await connect(page);
  const title = page.getByRole('heading', { level: 1 });

  await page.locator('body').click({ position: { x: 600, y: 650 } });
  await page.keyboard.press('Meta+Alt+Digit2');
  await expect(title).toContainText('Today');
  await page.keyboard.press('Meta+Alt+Digit1');
  await expect(title).toContainText('Inbox');
  await page.keyboard.press('Meta+Alt+Digit3');
  await expect(title).toContainText('Scheduled');

  await page.keyboard.press('Meta+Shift+Slash');
  const help = page.getByRole('dialog');
  // The Go to Inbox row lists Opt+Cmd+1 alone.
  await expect(help.locator('dt', { hasText: 'Go to Inbox' }).locator('+ dd')).toHaveText('⌥⌘1');
  await expect(help).toContainText('Add or remove a tag');
  await expect(help).not.toContainText('Filter by a tag');
  await context.close();
});
