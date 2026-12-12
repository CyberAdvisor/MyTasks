/**
 * Daily notes (FR-24.1): Settings › Daily Notes switches a note on in Today,
 * between the calendar events and the tag bar. Each line is a bullet (Return
 * starts the next), shown with light Markdown once left; the note syncs to
 * another device through the gist's own encrypted notes.json, and clearing
 * it clears it there too.
 *
 * The sidebar calendar and day views (FR-24.2 to FR-24.5): marks, a past
 * day's note and completed tasks (opened without reopening), a later day's
 * scheduled tasks and its note written ahead, a note found in Quick Find,
 * months and folding, and no note while the setting is off.
 */
import { expect, test, type Page } from '@playwright/test';
import { connect, openList, restoreSample, synced, watchErrors, openSettings } from './app';
import { fakeGitHub, FakeGitHub } from './fakeGitHub';
import { sampleRecords } from './sampleRecords';

async function dailyNotesSwitch(page: Page, on: boolean): Promise<void> {
  await page.getByRole('link', { name: 'Settings' }).click();
  const toggle = page.getByRole('switch', { name: 'Show the calendar and daily notes' });
  await expect(toggle).toBeChecked({ checked: !on });
  await toggle.setChecked(on);
}

const note = (page: Page) => page.getByRole('region', { name: 'Daily Note' });

test('a daily note in Today, switched on per device, synced to another device', async ({ browser }) => {
  const gh = new FakeGitHub();
  const first = await browser.newContext();
  await fakeGitHub(first, gh);
  const a = await first.newPage();
  const errors = watchErrors(a);
  await connect(a);

  // Off by default.
  await openList(a, 'Today');
  await expect(note(a)).toHaveCount(0);

  await dailyNotesSwitch(a, true);
  await openList(a, 'Today');
  await expect(note(a)).toBeVisible();
  // Between the title and the tasks: above the tag bar's place.
  const box = note(a).getByRole('textbox');
  await box.click();
  await expect(box).toHaveValue('- ');
  await box.pressSequentially('Recorded the intro');
  await box.press('Enter');
  await box.pressSequentially('Ad read by **Tuesday**');
  await expect(box).toHaveValue('- Recorded the intro\n- Ad read by **Tuesday**');
  // Leaving it shows the bullets, with bold drawn.
  await box.blur();
  await expect(note(a).getByRole('listitem')).toHaveText(['Recorded the intro', 'Ad read by Tuesday']);
  await expect(note(a).locator('strong')).toHaveText('Tuesday');

  // The note reaches the gist in its own file, encrypted.
  const id = [...gh.gists.keys()][0];
  await expect.poll(() => gh.file(id, 'notes.json'), { timeout: 15_000 }).toBeTruthy();
  expect(JSON.parse(gh.file(id, 'notes.json')!)).toMatchObject({ app: 'mytasks-notes' });
  expect(gh.file(id, 'notes.json')).not.toContain('Recorded');
  await synced(a);

  // Another device: off there until switched on, then the same note.
  const second = await browser.newContext();
  await fakeGitHub(second, gh);
  const b = await second.newPage();
  await connect(b);
  await openList(b, 'Today');
  await expect(note(b)).toHaveCount(0);
  await dailyNotesSwitch(b, true);
  await openList(b, 'Today');
  await expect(note(b).getByRole('listitem')).toHaveText(['Recorded the intro', 'Ad read by Tuesday']);

  // Cleared on the second device, it's cleared on the first.
  const before = gh.file(id, 'notes.json');
  await note(b).getByRole('listitem').first().click();
  const boxB = note(b).getByRole('textbox');
  await boxB.fill('');
  await boxB.blur();
  await expect(note(b).getByRole('listitem')).toHaveCount(0);
  await expect.poll(() => gh.file(id, 'notes.json'), { timeout: 15_000 }).not.toBe(before);
  await a.reload();
  await openList(a, 'Today');
  await expect(note(a).getByRole('textbox')).toHaveValue('', { timeout: 15_000 });

  // Notes the gist holds that can't be read here: the sidebar says so, and Fix shows what to do (1.28.0).
  gh.gists.get(id)!.files['notes.json'] = { content: '{"app":"mytasks-notes"}' };
  await a.getByText(/^Synced /).click();
  await a.getByRole('link', { name: 'Daily notes not syncing Fix' }).click();
  await expect(a.getByRole('alert').filter({ hasText: 'The daily notes in your gist can’t be read here' })).toContainText('Reload My Tasks');
  expect(errors).toEqual([]);
  await first.close();
  await second.close();
});

/** An icon's drawing and colour, to compare one icon with another. */
type IconLook = { shape: string; color: string };

/** The icon before the page's title. */
function headerIcon(page: Page): Promise<IconLook> {
  return page.locator('header .title svg').first().evaluate((svg) => ({ shape: svg.innerHTML, color: getComputedStyle(svg).stroke }));
}

/** The icon of one of the sidebar's lists, by its key (`data-list`). */
function sidebarIcon(page: Page, list: string): Promise<IconLook> {
  return page.locator(`a.item[data-list="${list}"] svg`).evaluate((svg) => ({ shape: svg.innerHTML, color: getComputedStyle(svg).stroke }));
}

/** The sidebar calendar's button for `date`, moving to its month first. */
async function dayButton(page: Page, date: string) {
  const calendar = page.getByRole('region', { name: 'Calendar', exact: true });
  const shown = await calendar.locator('button[data-date]').first().getAttribute('data-date');
  const months = (Number(date.slice(0, 4)) - Number(shown!.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(shown!.slice(5, 7));
  for (let i = 0; i < Math.abs(months); i++) {
    await calendar.getByRole('button', { name: months > 0 ? 'Next month' : 'Previous month' }).click();
  }
  return calendar.locator(`button[data-date="${date}"]`);
}

test('the sidebar calendar opens past and later days; a completed task opens without reopening', async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  const now = new Date();
  const { day, todo, project, backup } = sampleRecords(now);
  // Completed the day before (the sample's records were changed then), and one task three days on.
  // Zebra comes before Apple in the sidebar.
  const zebra = project('zebra', 'Zebra');
  const apple = project('apple', 'Apple');
  const sample = backup({
    areas: [],
    projects: [zebra, apple],
    headings: [],
    todos: [
      todo('done', 'Order dog food', { status: 'completed' }),
      todo('apple-low', 'Apple low', { status: 'completed', projectId: 'apple', priority: 3 }),
      todo('apple-high', 'Apple high', { status: 'completed', projectId: 'apple', priority: 1 }),
      todo('zebra-task', 'Zebra task', { status: 'completed', projectId: 'zebra' }),
      todo('later', 'Plan the listener episode', { start: 'unscheduled', startDate: day(3), reminder: `${day(3)}T08:00` }),
    ],
    checklistItems: [],
    tags: [],
    contexts: [],
    savedSearches: [],
  });
  const yesterday = day(-1);
  await connect(page);
  await restoreSample(page, sample);
  await dailyNotesSwitch(page, true);
  await openList(page, 'Today');
  const calendar = page.getByRole('region', { name: 'Calendar', exact: true });
  await expect(calendar).toBeVisible();
  await expect(calendar.locator(`button[data-date="${day()}"]`)).toHaveAttribute('aria-current', 'date');
  await expect(await dayButton(page, day(3))).toHaveAccessibleName(/tasks scheduled$/);

  // A past day: its note, written there, and the task completed that day.
  await (await dayButton(page, yesterday)).click();
  await expect(page).toHaveURL(new RegExp(`#/day/${yesterday}$`));
  const completed = page.getByRole('heading', { name: 'Completed that day' });
  await expect(completed).toBeVisible();
  // Its header's icon is the sidebar's Completed icon, in its colour.
  expect(await headerIcon(page)).toEqual(await sidebarIcon(page, 'logbook'));
  // Grouped by project in sidebar order, "No project" last, each by priority (FR-24.3).
  const groups = page.locator('section.group');
  await expect(groups.locator('h2')).toHaveText(['Zebra', 'Apple', 'No project']);
  await expect(groups.nth(1).locator('li.row')).toHaveText([/Apple high/, /Apple low/]);
  const row = page.locator('li.row', { hasText: 'Order dog food' });
  await expect(row.getByRole('checkbox')).toBeChecked();
  const box = note(page).getByRole('textbox');
  await box.click();
  await box.pressSequentially('Vet visit booked for March');
  await box.blur();
  await expect(note(page).getByRole('listitem')).toHaveText(['Vet visit booked for March']);
  await expect(await dayButton(page, yesterday)).toHaveAccessibleName(/has a note$/);

  // The completed task opens on a double-click, editable, and stays completed.
  await row.getByText('Order dog food').dblclick();
  const card = page.getByRole('group', { name: 'Edit task' });
  await expect(card).toBeVisible();
  const title = card.getByLabel('Title', { exact: true });
  await title.fill('Order dog food and treats');
  await page.keyboard.press('Escape');
  const renamed = page.locator('li.row', { hasText: 'Order dog food and treats' });
  await expect(renamed.getByRole('checkbox')).toBeChecked();
  // Return opens it from the keyboard too.
  await renamed.getByText('Order dog food and treats').click();
  await page.keyboard.press('Enter');
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');

  // A later day: its scheduled task, with the reminder's time beside the bell.
  await (await dayButton(page, day(3))).click();
  await expect(page.getByRole('heading', { name: 'Scheduled' })).toBeVisible();
  // Its header's icon is the sidebar's Scheduled icon.
  expect(await headerIcon(page)).toEqual(await sidebarIcon(page, 'scheduled'));
  // Its note can be written ahead, and the day's dot says so.
  const ahead = note(page).getByRole('textbox');
  await ahead.click();
  await ahead.pressSequentially('Pack the mic');
  await ahead.blur();
  await expect(note(page).getByRole('listitem')).toHaveText(['Pack the mic']);
  await expect(await dayButton(page, day(3))).toHaveAccessibleName(/has a note$/);
  await expect(page.locator('li.row', { hasText: 'Plan the listener episode' }).locator('.remind')).toHaveText(/8:00 AM$/);

  // Quick Find finds the note and opens its day.
  await page.keyboard.press('/');
  const field = page.getByRole('combobox', { name: 'Quick Find' });
  await field.fill('vet march');
  await field.press('Enter');
  const found = page.getByRole('option', { name: /^Daily note ·/ });
  await expect(found).toContainText('Vet visit booked for March');
  await found.click();
  await expect(page).toHaveURL(new RegExp(`#/day/${yesterday}$`));

  // The month's name returns to this month; the calendar folds away, remembered after a reload.
  await calendar.getByRole('button', { name: 'Next month' }).click();
  await calendar.locator('button.month').click(); // titled "This month"
  await expect(calendar.locator(`button[data-date="${day()}"]`)).toBeVisible();
  await calendar.getByRole('button', { name: 'Fold the calendar' }).click();
  await expect(calendar.locator('button[data-date]')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Show the calendar' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Calendar', exact: true }).locator('button[data-date]')).toHaveCount(0);

  // With Daily Notes off on this device, a day's address shows no note.
  await dailyNotesSwitch(page, false);
  await page.evaluate((d) => (location.hash = `#/day/${d}`), yesterday);
  await expect(page.getByRole('heading', { name: 'Completed that day' })).toBeVisible();
  await expect(note(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('old notes archived to a Markdown file; a backup saves and restores the notes (FR-24.6, FR-12.8)', async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await dailyNotesSwitch(page, true);
  // Keep each file's contents as the app hands it to the browser.
  await page.evaluate(() => {
    const make = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob: Blob) => (((window as unknown as { saved: Blob }).saved = blob), make(blob));
  });
  const saved = () => page.evaluate(() => (window as unknown as { saved: Blob }).saved.text());

  // A note on a day two years ago, and one today.
  const old = new Date(Date.now() - 730 * 86_400_000).toISOString().slice(0, 10);
  await page.evaluate((d) => (location.hash = `#/day/${d}`), old);
  await note(page).getByRole('textbox').click();
  await note(page).getByRole('textbox').pressSequentially('Long ago');
  await note(page).getByRole('textbox').blur();
  await openList(page, 'Today');
  await note(page).getByRole('textbox').click();
  await note(page).getByRole('textbox').pressSequentially('Backed up');
  await note(page).getByRole('textbox').blur();
  await expect(note(page).getByRole('listitem')).toHaveText(['Backed up']);
  await synced(page);

  // Save Backup: the file holds both notes.
  await openSettings(page, 'data');
  const backupDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save Backup', exact: true }).click();
  await backupDownload;
  const backup = await saved();
  expect(JSON.parse(backup)).toMatchObject({ formatVersion: 2, notes: [{ text: '- Long ago' }, { text: '- Backed up' }] });

  // Archive Notes…: only the old day's note goes to the file, then it's gone.
  const section = page.getByRole('region', { name: 'Daily Notes' });
  await expect(section.getByLabel('Archive notes older than')).toHaveValue('365');
  await section.getByRole('button', { name: 'Archive Notes…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Archive 1 daily note?' });
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Archive', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^My[ _]Tasks[ _]Personal[ _]notes[ _]archive[ _]\d{4}-\d{2}-\d{2}\.md$/);
  const md = await saved();
  expect(md).toMatch(/^# My Tasks daily notes\n\n## \w+day, .+\n\n- Long ago\n$/);
  await page.getByRole('dialog', { name: 'Did the file save?' }).getByRole('button', { name: 'Remove Them' }).click();
  await expect(section.getByRole('status')).toContainText('Archived 1 daily note.');
  await section.getByRole('button', { name: 'Archive Notes…' }).click();
  await expect(section.getByRole('status')).toContainText('No daily notes before');
  await page.evaluate((d) => (location.hash = `#/day/${d}`), old);
  await expect(note(page).getByRole('listitem')).toHaveCount(0);

  // Today's note changed, then the backup restored: both notes come back.
  await openList(page, 'Today');
  await note(page).getByRole('listitem').first().click();
  await note(page).getByRole('textbox').fill('- Changed since');
  await note(page).getByRole('textbox').blur();
  await openSettings(page, 'data');
  await page.locator('input[type=file][accept^=".json"]').evaluate((input: HTMLInputElement, text) => {
    const files = new DataTransfer();
    files.items.add(new File([text], 'backup.json', { type: 'application/json' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, backup);
  const confirm = page.getByRole('dialog');
  await expect(confirm).toContainText('and 2 daily notes');
  await expect(confirm).toContainText('Your daily notes are replaced with the backup’s too.');
  await confirm.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByText(/^Restored from the backup/)).toBeVisible({ timeout: 15_000 });
  await openList(page, 'Today');
  await expect(note(page).getByRole('listitem')).toHaveText(['Backed up']);
  await page.evaluate((d) => (location.hash = `#/day/${d}`), old);
  await expect(note(page).getByRole('listitem')).toHaveText(['Long ago']);

  // #/settings/notes (the sidebar's Make room for the notes) opens at Daily Notes.
  await page.evaluate(() => (location.hash = '#/settings/notes'));
  await expect(page.getByRole('heading', { name: 'Daily Notes' })).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});
