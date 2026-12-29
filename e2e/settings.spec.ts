/**
 * Settings by category (FR-25.1): on a Mac or iPad a category list beside the
 * open category, General first; Up and Down move through it; each category
 * has its own address. The phone's list and pages are in phone.spec.ts.
 */
import { test, expect } from '@playwright/test';
import { connect, openSettings, watchErrors } from './app';
import { fakeGitHub } from './fakeGitHub';

test('Settings opens General beside its categories, and the list moves with the keyboard', async ({ page, context }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await page.getByRole('link', { name: 'Settings' }).click();
  const nav = page.getByRole('navigation', { name: 'Settings categories' });
  await expect(nav.getByRole('link')).toHaveText([
    /^General/,
    /^Sync and gists/,
    /^Your data/,
    /^Lists and priorities/,
    /^Tags and contexts/,
    /^Calendar and reminders/,
    /^Questions, Problems, Suggestions\?/,
    /^About My Tasks/,
  ]);
  await expect(nav.getByRole('link', { name: /^General/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('region', { name: 'General' }).getByRole('heading', { name: 'Appearance' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sync', exact: true })).toHaveCount(0);

  // A click opens a category at its own address; Down and Up move through the list.
  await nav.getByRole('link', { name: /^Your data/ }).click();
  await expect(page).toHaveURL(/#\/settings\/data$/);
  await expect(page.getByRole('heading', { name: 'Backup' })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page).toHaveURL(/#\/settings\/lists$/);
  await expect(page.getByRole('heading', { name: 'Priority Settings' })).toBeVisible();
  await expect(nav.getByRole('link', { name: /^Lists and priorities/ })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page).toHaveURL(/#\/settings\/sync$/);
  await expect(page.getByRole('list', { name: 'Your Gists' })).toBeVisible();
  // The sidebar's Settings stays marked at every category.
  await expect(page.getByRole('link', { name: 'Settings', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});

test('Questions, Problems, Suggestions? says what is missing, then writes the email (FR-25.3)', async ({ page, context }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openSettings(page, 'contact');
  const create = page.getByRole('button', { name: 'Create Email' });
  const name = page.getByLabel('Name', { exact: true });
  await create.click();
  await expect(name).toBeFocused();
  for (const text of ['Enter your name.', 'Enter an email address, like name@example.com.', 'Choose Question, Problem or Suggestion.', 'Enter the details.']) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await expect(page.getByText('Your email should now be open')).toHaveCount(0);

  await name.fill('Alex Example');
  await expect(page.getByText('Enter your name.')).toHaveCount(0);
  await page.getByLabel('Contact email').fill('alex@example.com');
  await page.getByRole('button', { name: 'Suggestion', exact: true }).click();
  await page.getByLabel('Details', { exact: true }).fill('Add a week view');
  await create.click();
  await expect(page.getByText('Your email should now be open')).toBeVisible();
  const again = page.getByRole('link', { name: 'Open the email again' });
  await expect(again).toHaveAttribute('href', /^mailto:cyberadvisor@icloud\.com\?subject=My%20Tasks%20Suggestion%3A%20Add%20a%20week%20view&body=/);

  // What's typed stays while the app is open; a change clears the email made before.
  await openSettings(page, 'about');
  await openSettings(page, 'contact');
  await expect(name).toHaveValue('Alex Example');
  expect(errors).toEqual([]);
});
