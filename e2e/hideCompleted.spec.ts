/**
 * Today's Hide / Show button for completed tasks: after the ⋯, only when
 * there is something to hide, and back to the synced setting Show completed
 * tasks in Today whenever the app opens (FR-16.9).
 */
import { expect, test } from '@playwright/test';
import { addTask, connect, openList, openSettings, synced } from './app';
import { FakeGitHub, fakeGitHub } from './fakeGitHub';

test('Today hides and shows its completed tasks, and shows them again after a reload', async ({ page, context }) => {
  await fakeGitHub(context);
  await connect(page);
  await openList(page, 'Today');
  await addTask(page, 'Water the plants');
  await addTask(page, 'Feed the cat');
  const button = page.getByRole('button', { name: /^(Hide|Show)$/ });
  // Nothing completed yet: no button.
  await expect(button).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Complete: Feed the cat' }).click();
  // The task stays, struck through, for its 2 seconds; then Hide appears.
  await expect(page.getByRole('button', { name: 'Hide' })).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Hide' }).click();
  await expect(page.getByText('Feed the cat')).toHaveCount(0);
  await expect(page.getByText('Water the plants')).toBeVisible();

  await page.getByRole('button', { name: 'Show' }).click();
  await expect(page.getByText('Feed the cat')).toBeVisible();

  // Hidden, then the app opens again: completed tasks show.
  await page.getByRole('button', { name: 'Hide' }).click();
  await expect(page.getByText('Feed the cat')).toHaveCount(0);
  await page.reload();
  await openList(page, 'Today');
  await expect(page.getByText('Feed the cat')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hide' })).toBeVisible();

  // On a phone, the title, the ⋯ and the button stay on one line.
  await page.setViewportSize({ width: 390, height: 760 });
  const top = async (name: string, role: 'heading' | 'button') => (await page.getByRole(role, { name, exact: true }).boundingBox())!;
  const title = await top('Today', 'heading');
  const hide = await top('Hide', 'button');
  expect(hide.y).toBeLessThan(title.y + title.height);
  expect(hide.x).toBeGreaterThan(title.x + title.width);
});

test('Show completed tasks in Today is synced: another device starts hidden, and the button lasts until the app opens', async ({ browser }) => {
  const gh = new FakeGitHub();
  const first = await browser.newContext();
  await fakeGitHub(first, gh);
  const a = await first.newPage();
  await connect(a);
  await openList(a, 'Today');
  await addTask(a, 'Water the plants');
  await addTask(a, 'Feed the cat');
  await a.getByRole('checkbox', { name: 'Complete: Feed the cat' }).click();
  await expect(a.getByRole('button', { name: 'Hide' })).toBeVisible({ timeout: 5000 });

  // Switched off in Settings › Lists and priorities: Today hides them on this device at once.
  await openSettings(a, 'lists');
  const setting = a.getByRole('switch', { name: 'Show completed tasks in Today' });
  await expect(setting).toBeChecked();
  const writes = gh.writes;
  await setting.click();
  await expect(setting).not.toBeChecked();
  await openList(a, 'Today');
  await expect(a.getByText('Feed the cat')).toHaveCount(0);
  await expect(a.getByRole('button', { name: 'Show' })).toBeVisible();
  // Wait for the upload that carries the setting, about 2 seconds after it.
  await expect.poll(() => gh.writes, { timeout: 15_000 }).toBeGreaterThan(writes);
  await synced(a);

  // Another device starts with them hidden; Show there lasts until the app opens again.
  const second = await browser.newContext();
  await fakeGitHub(second, gh);
  const b = await second.newPage();
  await connect(b);
  await openList(b, 'Today');
  await expect(b.getByText('Water the plants')).toBeVisible();
  await expect(b.getByText('Feed the cat')).toHaveCount(0);
  await b.getByRole('button', { name: 'Show' }).click();
  await expect(b.getByText('Feed the cat')).toBeVisible();
  await b.reload();
  await openList(b, 'Today');
  await expect(b.getByText('Water the plants')).toBeVisible();
  await expect(b.getByText('Feed the cat')).toHaveCount(0);
  await first.close();
  await second.close();
});
