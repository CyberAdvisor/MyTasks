/**
 * Quick Find (FR-9.1): it searches when Return is pressed, not as you type
 * (NFR-7); a second Return opens the highlighted result, and typing again
 * clears the results. A priority found there saves as a sidebar list
 * (FR-15.1).
 */
import { test, expect } from '@playwright/test';
import { addTask, connect, openList, watchErrors } from './app';
import { fakeGitHub } from './fakeGitHub';

test('searches on Return, opens on the next Return, and clears when the text changes', async ({ browser }) => {
  const context = await browser.newContext();
  await fakeGitHub(context);
  const page = await context.newPage();
  const errors = watchErrors(page);
  await connect(page);
  await addTask(page, 'Buy milk');
  await addTask(page, 'Buy bread');

  await page.keyboard.press('/');
  const find = page.getByRole('dialog', { name: 'Quick Find' });
  const field = find.getByRole('combobox', { name: 'Quick Find' });
  const results = find.getByRole('listbox', { name: 'Results' });
  await expect(field).toBeFocused();

  // Typing doesn't search.
  await field.pressSequentially('buy');
  await expect(find.getByText('Press Return to search.')).toBeVisible();
  await expect(results).toHaveCount(0);

  // Return searches.
  await field.press('Enter');
  await expect(results.getByRole('option', { name: /Buy milk/ })).toBeVisible();
  await expect(results.getByRole('option', { name: /Buy bread/ })).toBeVisible();

  // Typing again clears the results until the next Return.
  await field.pressSequentially(' m');
  await expect(results).toHaveCount(0);
  await expect(find.getByText('Press Return to search.')).toBeVisible();
  await field.press('Enter');
  await expect(results.getByRole('option')).toHaveCount(2); // Buy milk, and the full-results row
  await expect(results.getByRole('option', { name: /Buy bread/ })).toHaveCount(0);

  // With results showing, Return opens the highlighted one (shown in its list with its card open).
  await field.press('Enter');
  await expect(find).toBeHidden();
  await expect(page.locator('main .card textarea.title')).toHaveValue('Buy milk');

  expect(errors).toEqual([]);
  await context.close();
});

test('a priority found in Quick Find saves as a sidebar list of its open tasks (FR-15.1)', async ({ browser }) => {
  const context = await browser.newContext();
  await fakeGitHub(context);
  const page = await context.newPage();
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Inbox');
  await addTask(page, 'Call the bank');
  await addTask(page, 'Water the plants');
  await page.locator('main li.row', { hasText: 'Call the bank' }).click();
  await page.keyboard.press('Alt+Digit1');
  await expect(page.locator('main li.row .prio', { hasText: 'P1' })).toBeVisible();

  // Quick Find: "p1" offers the priority, with its count, and opens its results.
  await page.keyboard.press('/');
  const find = page.getByRole('dialog', { name: 'Quick Find' });
  const field = find.getByRole('combobox', { name: 'Quick Find' });
  await field.pressSequentially('p1');
  await field.press('Enter');
  const option = find.getByRole('option', { name: /Priority: P1/ });
  await expect(option).toContainText('1 open task');
  await option.click();
  await expect(page.locator('main li.row', { hasText: 'Call the bank' })).toBeVisible();
  await expect(page.locator('main li.row', { hasText: 'Water the plants' })).toHaveCount(0);

  // Save Search: P1 is chosen in the dialog's priority row, and the search is named after it.
  await page.getByRole('button', { name: 'Save Search' }).click();
  const dialog = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Save Search' }) });
  const row = dialog.getByRole('group', { name: 'Only tasks with priority' });
  await expect(row.getByRole('button', { name: 'P1' })).toHaveAttribute('aria-pressed', 'true');
  await expect(row.getByRole('button', { name: 'No priority' })).toHaveAttribute('aria-pressed', 'false');
  await expect(dialog.getByLabel('Name')).toHaveValue('P1');
  await dialog.getByRole('button', { name: 'Save' }).click();

  // The sidebar list counts the open P1 task; a second P1 task raises it.
  const saved = page.locator('nav a', { hasText: 'P1' });
  await expect(saved.locator('.count')).toHaveText('1');
  await openList(page, 'Inbox');
  await page.locator('main li.row', { hasText: 'Water the plants' }).click();
  await page.keyboard.press('Alt+Digit1');
  await expect(saved.locator('.count')).toHaveText('2');

  expect(errors).toEqual([]);
  await context.close();
});
