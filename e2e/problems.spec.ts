/**
 * Problems on this device (FR-25.2): a failed daily check shows a red line in
 * the sidebar, opening its details; the line clears when the check next
 * succeeds, and Settings › About My Tasks lists it.
 */
import { expect, test, type Page } from '@playwright/test';
import { connect, openSettings } from './app';
import { fakeGitHub } from './fakeGitHub';

/** Make reads of headings throw (or stop), as a broken record or database would break the daily check. */
async function failReads(page: Page, on: boolean): Promise<void> {
  await page.evaluate((v) => ((window as unknown as { __failHeadings: boolean }).__failHeadings = v), on);
}

/** Come back to the app, which runs the daily check (FR-3.5). */
async function comeBack(page: Page): Promise<void> {
  await page.waitForTimeout(1100); // onReturn ignores a second return within a second
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
}

test('a failed daily check shows in the sidebar until it next succeeds', async ({ context }) => {
  await fakeGitHub(context);
  await context.addInitScript(() => {
    const original = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (this: IDBObjectStore, ...args: unknown[]) {
      if ((window as unknown as { __failHeadings?: boolean }).__failHeadings && this.name === 'headings') {
        throw new DOMException('Read refused by the test', 'UnknownError');
      }
      return (original as (...a: unknown[]) => IDBRequest).apply(this, args);
    } as typeof original;
  });
  const page = await context.newPage();
  await connect(page);
  const line = page.getByRole('button', { name: /The daily check failed/ });
  await expect(line).toHaveCount(0);

  // Offline, so the return's sync doesn't reach GitHub.
  await context.setOffline(true);
  await failReads(page, true);
  await comeBack(page);
  await expect(line).toBeVisible();
  await failReads(page, false);

  await line.click();
  const dialog = page.getByRole('dialog', { name: 'The daily check failed' });
  await expect(dialog).toContainText('The daily check: priorities and repeats');
  await expect(dialog).toContainText('Read refused by the test');
  // Report it opens the contact page with the details filled in, and leaves the line.
  await dialog.getByRole('button', { name: 'Report it' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/settings\/contact$/);
  await expect(page.getByRole('button', { name: 'Problem', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Details', { exact: true })).toHaveValue(/Read refused by the test[\s\S]*Browser: /);
  await expect(line).toBeVisible();

  // The next check succeeds: the line clears by itself; the log keeps it.
  await comeBack(page);
  await expect(line).toHaveCount(0);
  await openSettings(page, 'about');
  const log = page.getByRole('region', { name: 'Problems on this device' });
  // (The refused read can break a sync too, which is logged as its own problem.)
  await expect(log.getByRole('listitem').filter({ hasText: 'The daily check' })).toHaveCount(1);
  await expect(log).toContainText('Read refused by the test');
  await log.getByRole('button', { name: 'Clear' }).click();
  await expect(log).toContainText('None.');
});
