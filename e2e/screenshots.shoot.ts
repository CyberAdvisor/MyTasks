/**
 * `npm run screenshots`: retake the README and website screenshots from the
 * current code, with Marcus Reyes's sample from the book (e2e/marcusPage.ts,
 * never real tasks), against a faked GitHub: Today grouped by his priorities,
 * with the day's calendar events, as in the book, and one task checked off so
 * Today shows its Hide button. Settings › Daily Notes is on, so the Mac
 * pictures show the sidebar's month calendar, and Today shows Monday's note,
 * written here rather than in the sample so the book's pictures don't change.
 * Not part of
 * `npm run test:ui`: it runs through playwright.screenshots.config.ts, and
 * writes:
 *
 * - docs/images/today.png (README) and site/assets/shots/desktop-light.png:
 *   Today on a Mac, 1440 × 900 at 2×, light
 * - site/assets/shots/desktop-dark.png: the same, dark
 * - site/assets/shots/phone-light.png: Today on an iPhone, 390 × 844 at 3×, light
 *
 * Run on a Mac, so the text is in the Mac's own font.
 */
import { expect, test, type Page } from '@playwright/test';
import { synced } from './app';
import { checkOffOne, go, groupToday, marcus, settle } from './marcusPage';

const SHOTS = 'site/assets/shots';

/** Marcus's note for Monday, following on from last Friday's "Monday:" line. */
const MONDAY_NOTE = ['Aurora X2 battery test starts today: day 1 of 7', '**Team call:** ask Priya about the edit'];

/**
 * Switch Settings › Daily Notes on (this device's setting, as the book's
 * chapter 11 picture does), open Today and write Monday's note through its
 * Daily Note box, as Marcus would, then let it sync.
 */
async function todayWithNote(page: Page): Promise<void> {
  await page.evaluate(() => localStorage.setItem('mytasks.dailyNotes', '1'));
  await page.reload();
  await synced(page);
  await go(page, '#/today', 'Invoice Brightline');
  const box = page.getByRole('region', { name: 'Daily Note' }).getByRole('textbox');
  await box.click();
  for (const [i, line] of MONDAY_NOTE.entries()) {
    if (i > 0) await box.press('Enter');
    await box.pressSequentially(line);
  }
  await box.blur();
  await expect(page.getByRole('region', { name: 'Daily Note' }).getByRole('listitem')).toHaveCount(MONDAY_NOTE.length);
  // The sync line is on the lists' screen (on an iPhone, not beside Today).
  await page.evaluate(() => (location.hash = '#/'));
  await synced(page);
  await go(page, '#/today', 'Invoice Brightline');
}

test('Mac screenshots, light and dark', async ({ browser }) => {
  const page = await marcus(browser);
  await todayWithNote(page);
  await groupToday(page, 'Priorities');
  await checkOffOne(page);
  await page.screenshot({ path: `${SHOTS}/desktop-light.png` });
  await page.screenshot({ path: 'docs/images/today.png' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/desktop-dark.png` });
});

test('iPhone screenshot, light', async ({ browser }) => {
  const page = await marcus(browser, true);
  await todayWithNote(page);
  await groupToday(page, 'Priorities');
  await checkOffOne(page);
  await page.screenshot({ path: `${SHOTS}/phone-light.png` });
});
