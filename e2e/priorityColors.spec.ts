/**
 * Priority colours (FR-14.16): Settings › Priority Settings › Labels and
 * colours gives each priority a swatch, which colours its chips and reaches
 * the gist's other devices. The phone's sheet is in phone.spec.ts.
 */
import { test, expect, type Page } from '@playwright/test';
import { addTask, connect, openList, synced, watchErrors } from './app';
import { FakeGitHub, fakeGitHub } from './fakeGitHub';

/** A chip's colour and text colour. */
function chipLook(page: Page, text: string): Promise<{ bg: string; ink: string }> {
  return page
    .locator('main li.row .prio', { hasText: text })
    .first()
    .evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, ink: getComputedStyle(el).color }));
}

const PURPLE = { bg: 'rgb(124, 58, 237)', ink: 'rgb(255, 255, 255)' };
const RED = { bg: 'rgb(220, 38, 38)', ink: 'rgb(255, 255, 255)' };

test('a priority takes the colour chosen in Settings, on every device', async ({ browser }) => {
  const gh = new FakeGitHub();
  const first = await browser.newContext();
  await fakeGitHub(first, gh);
  const a = await first.newPage();
  const errors = watchErrors(a);
  await connect(a);
  await openList(a, 'Inbox');
  await addTask(a, 'Call the bank');
  await a.locator('main li.row', { hasText: 'Call the bank' }).click();
  await a.keyboard.press('Alt+Digit1');
  await expect(a.locator('main li.row .prio', { hasText: 'P1' })).toBeVisible();
  expect(await chipLook(a, 'P1')).toEqual(RED);

  // Settings: P1's swatch opens the colours, titled; Purple is chosen and ticked.
  await a.evaluate(() => (location.hash = '#/settings'));
  await a.getByRole('button', { name: 'Colour for P1: Red' }).click();
  const picker = a.getByRole('dialog', { name: 'P1 colour' });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Red' })).toHaveAttribute('aria-pressed', 'true');
  await picker.getByRole('button', { name: 'Purple' }).click();
  await expect(picker).toBeHidden();
  await expect(a.getByRole('button', { name: 'Colour for P1: Purple' })).toBeVisible();
  await expect(a.getByRole('button', { name: 'Reset All Colours' })).toBeVisible();

  // The task's chip follows, and keeps it after a reload.
  await openList(a, 'Inbox');
  expect(await chipLook(a, 'P1')).toEqual(PURPLE);
  await a.reload();
  await expect(a.locator('main li.row .prio', { hasText: 'P1' })).toBeVisible();
  expect(await chipLook(a, 'P1')).toEqual(PURPLE);
  await expect(a.getByText('Syncing…')).toBeHidden({ timeout: 15_000 });
  await synced(a);

  // A second device gets the colour with the gist.
  const second = await browser.newContext();
  await fakeGitHub(second, gh);
  const b = await second.newPage();
  await connect(b);
  await openList(b, 'Inbox');
  await expect(b.locator('main li.row .prio', { hasText: 'P1' })).toBeVisible();
  expect(await chipLook(b, 'P1')).toEqual(PURPLE);

  // Reset puts the default back.
  await a.evaluate(() => (location.hash = '#/settings'));
  await a.getByRole('button', { name: 'Colour for P1: Purple' }).click();
  await a.getByRole('dialog', { name: 'P1 colour' }).getByRole('button', { name: 'Reset to Red' }).click();
  await expect(a.getByRole('button', { name: 'Colour for P1: Red' })).toBeVisible();
  await expect(a.getByRole('button', { name: 'Reset All Colours' })).toHaveCount(0);

  expect(errors).toEqual([]);
  await first.close();
  await second.close();
});
