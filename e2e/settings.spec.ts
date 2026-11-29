/**
 * Settings by category (FR-25.1): on a Mac or iPad a category list beside the
 * open category, General first; Up and Down move through it; each category
 * has its own address. The phone's list and pages are in phone.spec.ts.
 */
import { test, expect } from '@playwright/test';
import { connect, watchErrors } from './app';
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
