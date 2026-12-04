/**
 * `npm run screenshots:guide`: the Guide's pictures, from Marcus Reyes's
 * sample (e2e/marcusData.ts), never real tasks, taken in the same run as the
 * book's (e2e/book.shoot.ts) and the website's (e2e/screenshots.shoot.ts).
 * Not part of `npm run test:ui`: it runs through
 * playwright.screenshots.config.ts and writes to site/assets/guide/, one PNG
 * per article, named for the article's slug (guide/guide.json). Light
 * appearance; the Mac at 1440 × 900 at 2×, the iPhone at 390 × 844 at 3×.
 * Each picture is clipped to the part of the window its section is about (a
 * card, a picker, a dialog, a Settings page), so it reads at the article's
 * width. Run on a Mac, so the text is in the Mac's font.
 *
 * The scenes run in an order that keeps each one's settings from reaching
 * the next: Task Titles and Daily Notes, both per device, are switched on
 * only for the last scenes that need them.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { pickImportFile, openSettings, synced } from './app';
import { fakeGitHub } from './fakeGitHub';
import { go, groupToday, marcus, settle } from './marcusPage';

/** Show the installed app on a Mac (the reference platform): Mod is Cmd, the full key set applies, and no Install line shows. */
const INSTALLED_MAC = () => {
  Object.defineProperty(navigator, 'standalone', { value: true });
  Object.defineProperty(navigator, 'platform', { value: 'MacIntel' });
};

const SHOTS = 'site/assets/guide';
/** Space kept around the part shown, in CSS pixels. */
const PAD = 16;

/**
 * Take a picture of the smallest box holding every one of `parts`, with
 * `pad` around it, kept inside the window, at most `maxWidth` wide (so the
 * text reads at the article's width) and `maxHeight` tall. A dialog is
 * taken with no pad, so none of the dimmed page behind it shows.
 */
async function shot(page: Page, name: string, parts: Locator[], { maxHeight = 900, maxWidth = 820, pad = PAD } = {}): Promise<void> {
  await settle(page);
  const boxes = [];
  for (const part of parts) {
    const box = await part.boundingBox();
    if (!box) throw new Error(`${name}: a part to show isn't on screen`);
    boxes.push(box);
  }
  const view = page.viewportSize()!;
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const right = Math.min(view.width, x + maxWidth, Math.max(...boxes.map((b) => b.x + b.width)) + pad);
  const bottom = Math.min(view.height, y + maxHeight, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
  await page.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x, y, width: right - x, height: bottom - y } });
}

/** The list pane (the window less the sidebar). */
const main = (page: Page) => page.locator('main').first();
/** An open task's card. */
const card = (page: Page) => page.getByRole('group', { name: 'Edit task' });

/** Open a task's card with a double-click, brought fully into view. */
async function openCard(page: Page, title: string): Promise<void> {
  await page.getByText(title, { exact: true }).first().dblclick();
  await expect(card(page)).toBeVisible();
  await card(page).evaluate((c) => c.scrollIntoView({ block: 'center' }));
}

test('Mac', async ({ browser }) => {
  // Twenty-one pictures take longer than one test's usual 30 seconds.
  test.setTimeout(240_000);

  // Your GitHub token and passphrase: Setup, before anything is connected.
  const fresh = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
  await fresh.addInitScript(INSTALLED_MAC);
  await fakeGitHub(fresh);
  const setup = await fresh.newPage();
  await setup.goto('/app/');
  await expect(setup.getByLabel('Personal access token')).toBeVisible();
  await shot(setup, 'token-and-passphrase', [setup.locator('form').first()]);
  await fresh.close();

  const page = await marcus(browser);
  await page.addInitScript(INSTALLED_MAC);
  await page.reload();
  await synced(page);

  // Your first ten minutes: Today, Monday morning, by priority.
  await go(page, '#/today', 'Invoice Brightline');
  await groupToday(page, 'Priorities');
  await shot(page, 'first-ten-minutes', [main(page)], { maxHeight: 640 });

  // The lists explained: the sidebar's lists, Inbox to Trash.
  await shot(page, 'lists', [page.getByRole('navigation', { name: 'Lists' })], { maxHeight: 700 });

  // Adding and editing tasks: an open card with its note.
  await go(page, '#/project/ces', 'Book hotel near the convention center');
  await openCard(page, 'Book hotel near the convention center');
  await shot(page, 'adding-and-editing', [card(page)]);
  await page.keyboard.press('Escape');

  // Start dates and deadlines: the card's Start Date picker.
  await go(page, '#/project/ces', 'Book flights to Las Vegas');
  await openCard(page, 'Book flights to Las Vegas');
  // The Start Date slot is titled "Start Date" whether it shows a date or its icon.
  await card(page).getByTitle('Start Date', { exact: true }).click();
  const when = page.getByRole('dialog', { name: 'Start Date' });
  await expect(when).toBeVisible();
  await shot(page, 'start-dates-and-deadlines', [card(page), when]);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  // Areas, projects and headings: a project with its headings.
  await go(page, '#/project/ces', 'Book flights to Las Vegas');
  await shot(page, 'areas-and-projects', [main(page)], { maxHeight: 640 });

  // Tags and contexts: Today by context, with the tag bar.
  await go(page, '#/today', 'Invoice Brightline');
  await groupToday(page, 'Contexts');
  await shot(page, 'tags-and-contexts', [main(page)], { maxHeight: 640 });
  await groupToday(page, 'All');

  // Priorities: the card's Priority picker.
  await openCard(page, 'Invoice Brightline for October reads');
  // A task with a priority shows it as a chip ("Priority: …"); one without, a Priority button.
  await card(page).getByRole('button', { name: /^Priority/ }).first().click();
  const priority = page.getByRole('dialog', { name: 'Priority' });
  await expect(priority).toBeVisible();
  await shot(page, 'priorities', [card(page), priority]);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  // Finding things and saved searches: Quick Find's results.
  await go(page, '#/today', 'Invoice Brightline');
  await page.keyboard.press('Meta+F');
  const find = page.getByRole('dialog', { name: 'Quick Find' });
  await find.getByRole('combobox', { name: 'Quick Find' }).pressSequentially('episode');
  await find.getByRole('combobox', { name: 'Quick Find' }).press('Enter');
  await expect(find.getByRole('listbox', { name: 'Results' }).getByRole('option').first()).toBeVisible();
  await shot(page, 'finding', [find], { pad: 0 });
  await page.keyboard.press('Escape');

  // Find tasks by priority: Save Search's priority row, opened from Quick Find's
  // P1 result (Marcus calls P1 "Must today"), cancelled so nothing is saved.
  await page.keyboard.press('Meta+F');
  await find.getByRole('combobox', { name: 'Quick Find' }).pressSequentially('p1');
  await find.getByRole('combobox', { name: 'Quick Find' }).press('Enter');
  await find.getByRole('option', { name: /Priority: Must today/ }).click();
  await main(page).getByRole('button', { name: 'Save Search' }).click();
  const save = page.getByRole('dialog', { name: 'Save Search' });
  const prioRow = save.getByRole('group', { name: 'Only tasks with priority' });
  await expect(prioRow.getByRole('button', { name: /Must today/, pressed: true })).toBeVisible();
  // A small margin: the tag pills above and the Save button below sit close.
  await shot(page, 'finding-priority', [prioRow], { pad: 4 });
  await save.getByRole('button', { name: 'Cancel' }).click();

  // Repeating tasks and projects: Repeat… on one of Today's tasks, set to every 4 weeks on
  // Tuesday so the Next row (the first copy's date) and its preview show (cancelled).
  await go(page, '#/today', 'Swap Thursday school pickup with Elena');
  await page.getByText('Swap Thursday school pickup with Elena', { exact: true }).first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Repeat…' }).click();
  const repeat = page.getByRole('dialog', { name: 'Repeat' });
  await expect(repeat).toBeVisible();
  await repeat.getByLabel('Repeat', { exact: true }).selectOption('week');
  await repeat.getByLabel('Every', { exact: true }).fill('4');
  await repeat.getByLabel('Weekday').selectOption({ label: 'Tuesday' });
  await expect(repeat.getByRole('button', { name: 'Next' })).toContainText('Tue');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await shot(page, 'repeating', [repeat], { pad: 0 });
  await repeat.getByRole('button', { name: 'Cancel' }).click();

  // Reminders: the same task's card, with its reminder.
  await go(page, '#/scheduled', 'Give Biscuit his heartworm pill');
  await openCard(page, 'Give Biscuit his heartworm pill');
  await expect(card(page).getByText(/8:00 AM on each copy/)).toBeVisible();
  await shot(page, 'reminders', [card(page)]);
  await page.keyboard.press('Escape');

  // Calendar events: Today's events above the tasks.
  await go(page, '#/today', 'Invoice Brightline');
  await shot(page, 'calendar-events', [main(page)], { maxHeight: 300 });

  // Keyboard shortcuts: Keyboard Help, as the installed app shows it.
  await page.keyboard.press('Meta+Shift+Slash');
  const help = page.getByRole('dialog', { name: 'Keyboard Shortcuts' });
  await expect(help).toBeVisible();
  await shot(page, 'keyboard', [help], { pad: 0 });
  await page.keyboard.press('Escape');

  // Appearance and Settings, Syncing your devices, Several gists, Back up and restore.
  await openSettings(page, 'general');
  await shot(page, 'appearance-and-settings', [main(page)], { maxHeight: 700 });
  await openSettings(page, 'sync');
  await shot(page, 'syncing', [main(page)], { maxHeight: 700 });
  await page.getByRole('button', { name: 'Add Gist…' }).click();
  const addGist = page.getByRole('dialog', { name: 'Add Gist' });
  await expect(addGist).toBeVisible();
  await shot(page, 'several-gists', [addGist], { pad: 0 });
  await addGist.getByRole('button', { name: 'Cancel' }).click();
  await openSettings(page, 'data');
  await shot(page, 'backup', [main(page)], { maxHeight: 700 });

  // Importing your tasks: the preview of the website's sample file (cancelled).
  // The interface tests have no Node types, so the file comes from the build's own server.
  const sample = await (await page.request.get('/assets/import/mytasks-import-sample.csv')).text();
  await pickImportFile(page, 'mytasks-import-sample.csv', sample);
  const preview = page.getByRole('dialog', { name: 'Import “mytasks-import-sample.csv”?' });
  await expect(preview).toBeVisible();
  await shot(page, 'importing', [preview], { pad: 0 });
  await preview.getByRole('button', { name: 'Cancel' }).click();

  // Typing details in a title: a new task's highlights (Settings › Task Titles on).
  await page.evaluate(() => localStorage.setItem('mytasks.readTitles', '1'));
  await page.reload();
  await go(page, '#/inbox', 'Sign Leo');
  await page.getByRole('toolbar', { name: 'Actions' }).getByRole('button', { name: 'New Task' }).click();
  await page.keyboard.type('Call Nimbus about the ad read tomorrow 9am p1 #Sponsor');
  await expect(page.getByText('set on Return')).toBeVisible();
  await shot(page, 'title-words', [page.getByRole('group', { name: 'Edit task' })], { pad: 0 });
  // Cleared, the new task is taken back when its card closes: the sample stays as it was.
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Escape');

  // Daily notes: Today's note and the sidebar's calendar (Settings › Daily Notes on).
  await page.evaluate(() => localStorage.setItem('mytasks.dailyNotes', '1'));
  await page.reload();
  await synced(page);
  await go(page, '#/today', 'Invoice Brightline');
  const note = page.getByRole('region', { name: 'Daily Note' });
  await note.getByRole('textbox').click();
  await note.getByRole('textbox').pressSequentially('Aurora X2 battery test starts today: day 1 of 7');
  await note.getByRole('textbox').blur();
  await expect(note.getByRole('listitem')).toHaveCount(1);
  await shot(page, 'daily-notes', [page.getByRole('region', { name: 'Calendar', exact: true }), note], { maxWidth: 1100 });
});

test('iPhone', async ({ browser }) => {
  // Daily notes on an iPhone: the calendar at the top of the Home screen.
  const page = await marcus(browser, true);
  await page.evaluate(() => localStorage.setItem('mytasks.dailyNotes', '1'));
  await page.reload();
  await synced(page);
  await go(page, '#/', 'Inbox');
  await expect(page.getByRole('region', { name: 'Calendar', exact: true })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/daily-notes-iphone.png`, clip: { x: 0, y: 0, width: 390, height: 600 } });
});
