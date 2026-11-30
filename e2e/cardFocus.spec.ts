/**
 * Opening a task's card (v1.16.6): with a mouse, the cursor goes to the end of
 * the title, whether the card is opened with a double-click or Return; on a
 * touch screen nothing is focused, so the keyboard doesn't rise on every open.
 */
import { expect, test, type Page } from '@playwright/test';
import { addTask, connect, openList, watchErrors } from './app';
import { fakeGitHub } from './fakeGitHub';

/** The open card's title field, and where its cursor is. */
async function titleFocus(page: Page): Promise<{ focused: boolean; caret: number | null; length: number }> {
  return page.evaluate(() => {
    const title = document.querySelector<HTMLTextAreaElement>('textarea.title');
    return {
      focused: !!title && document.activeElement === title,
      caret: title?.selectionStart ?? null,
      length: title?.value.length ?? 0,
    };
  });
}

test('with a mouse, opening a card puts the cursor at the end of its title', async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Unscheduled');
  await addTask(page, 'Book flights');

  // A double-click opens it with the cursor after the last letter.
  await page.getByText('Book flights', { exact: true }).dblclick();
  await expect.poll(async () => (await titleFocus(page)).focused).toBe(true);
  expect(await titleFocus(page)).toEqual({ focused: true, caret: 12, length: 12 });
  await page.keyboard.type(' to Rome');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Book flights to Rome', { exact: true })).toBeVisible();

  // Return on the selected row does the same.
  await page.getByText('Book flights to Rome', { exact: true }).click();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await titleFocus(page)).focused).toBe(true);
  expect(await titleFocus(page)).toEqual({ focused: true, caret: 20, length: 20 });
  expect(errors).toEqual([]);
});

test.describe('on an iPad', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });

  test('opening a card leaves its title unfocused', async ({ context, page }) => {
    await fakeGitHub(context);
    const errors = watchErrors(page);
    await connect(page);
    await openList(page, 'Unscheduled');
    await addTask(page, 'Book flights');
    await page.getByText('Book flights', { exact: true }).tap();
    await expect(page.locator('textarea.title')).toBeVisible();
    await page.waitForTimeout(200); // the card focuses its title on the frame it opens, if at all
    expect((await titleFocus(page)).focused).toBe(false);
    expect(errors).toEqual([]);
  });
});
