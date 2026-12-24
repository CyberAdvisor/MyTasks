/**
 * Reminders (FR-3.8): the Reminder field, and Settings' line saying reminders go to Apple Reminders,
 * show only once the Mac helper's calendar file says it writes reminders
 * (FR-21.10); then a reminder is set from the
 * task menu by typing, shows on the row and as the card's chip, is cleared
 * from the chip, and is set again with the keyboard command and a preset.
 * A new task's card has the field too (FR-1.1).
 * A reminder ticked in Reminders completes its task, with Undo (FR-21.11).
 * A Siri file left by a helper from before 1.27.0 is ignored.
 */
import { expect, test, type Page } from '@playwright/test';
import { addCalendar, addInbox, addTask, addTicks, connect, gistTaskId, openList, synced, watchErrors, openSettings } from './app';
import { fakeGitHub } from './fakeGitHub';
import { toLocalDate } from '../src/lib/model/dates';

const card = (page: Page) => page.locator('.card');

test('A reminder is set, shown, cleared and set again once the helper writes reminders', async ({ context, page }) => {
  const gh = await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Unscheduled');
  await addTask(page, 'Call the dentist');

  // Without the helper's mark there is no Reminder field and no menu item.
  await page.getByText('Call the dentist', { exact: true }).dblclick();
  await expect(card(page).getByRole('button', { name: 'Deadline' })).toBeVisible();
  await expect(card(page).getByRole('button', { name: 'Reminder' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByText('Call the dentist', { exact: true }).click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Deadline…' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Reminder…' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  const remindersLine = page.getByText('Your tasks’ reminders go to Apple Reminders');
  await openSettings(page, 'calendar');
  await expect(page.getByRole('heading', { name: 'Calendar Events' })).toBeVisible();
  await expect(remindersLine).toHaveCount(0);

  // The helper's calendar file says it writes this gist's reminders, and Settings says so.
  await synced(page);
  const today = toLocalDate(new Date());
  await addCalendar(gh, { format: 1, from: today, to: today, calendars: [], events: [], reminders: true });
  await page.reload();
  await openSettings(page, 'calendar');
  await expect(remindersLine).toBeVisible();
  await openList(page, 'Unscheduled');

  // Typed in the menu's picker.
  await page.getByText('Call the dentist', { exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Reminder…' }).click();
  await page.getByLabel('Type a date and time').fill('tomorrow 9am');
  await expect(page.getByText('Tomorrow, 9:00 AM · press Return')).toBeVisible();
  await page.getByLabel('Type a date and time').press('Enter');
  await expect(page.locator('li.row', { hasText: 'Call the dentist' }).getByLabel('Reminder: Tomorrow, 9:00 AM')).toBeVisible();
  // Beside the bell, the time with tomorrow's weekday (FR-7.3).
  await expect(page.locator('li.row', { hasText: 'Call the dentist' }).locator('.remind')).toHaveText(/^[A-Z][a-z]{2} 9:00 AM$/);

  // The helper on the Mac is stopped (1.31.0): Today and Scheduled say so, and so does the picker, until it runs again.
  const files = gh.gists.get([...gh.gists.keys()][0])!.files;
  const status = (problems: string[], checkedAt = new Date()) =>
    ({ content: JSON.stringify({ app: 'mytasks-helper', format: 1, checkedAt: checkedAt.toISOString(), problems, checkIn: 30 }) });
  const warning = page.getByRole('main').getByRole('link', { name: /new and changed reminders won’t alert you yet\. Fix$/ });
  files['helper.json'] = status(['stopped']);
  await page.getByText(/^Synced /).click();
  await openList(page, 'Scheduled');
  await expect(warning).toContainText('Mac helper stopped today at');
  files['helper.json'] = status([], new Date(Date.now() - 2 * 3_600_000));
  await page.getByText(/^Synced /).click();
  await expect(warning).toContainText('Mac asleep or helper stopped since');
  await openList(page, 'Today');
  await expect(warning).toBeVisible();
  await openList(page, 'Unscheduled');
  await expect(warning).toHaveCount(0);
  const waits = page.getByText('This won’t alert you until the helper on your Mac is running again.');
  await page.getByText('Call the dentist', { exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Reminder…' }).click();
  await expect(waits).toBeVisible();
  await page.keyboard.press('Escape');
  files['helper.json'] = status([]);
  await page.getByText(/^Synced /).click();
  await expect(page.getByRole('link', { name: /^Mac helper quiet/ })).toHaveCount(0);

  // The card's chip, which clears it; the bell button comes back.
  await page.getByText('Call the dentist', { exact: true }).dblclick();
  await card(page).getByRole('button', { name: 'Tomorrow, 9:00 AM' }).click();
  await expect(waits).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear Reminder' }).click();
  await expect(card(page).getByRole('button', { name: 'Reminder' })).toBeVisible();
  await page.keyboard.press('Escape');

  // The keyboard command (R in a browser tab) opens the picker; a preset sets it.
  await page.getByText('Call the dentist', { exact: true }).click();
  await page.keyboard.press('r');
  await page.getByRole('button', { name: /^Tomorrow/ }).click();
  await expect(card(page).getByRole('button', { name: 'Tomorrow, 9:00 AM' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a new task\'s card has the Reminder slot once the helper writes reminders', async ({ context, page }) => {
  const gh = await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Unscheduled');
  const quick = page.getByRole('group', { name: 'Edit task' });
  const newTask = page.getByRole('toolbar', { name: 'Actions' }).getByRole('button', { name: 'New Task' });

  // Without the helper's mark, the card has no Reminder slot.
  await newTask.click();
  await expect(quick.getByRole('button', { name: 'Deadline' })).toBeVisible();
  await expect(quick.getByRole('button', { name: 'Reminder' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(quick).toHaveCount(0);

  await synced(page);
  const today = toLocalDate(new Date());
  await addCalendar(gh, { format: 1, from: today, to: today, calendars: [], events: [], reminders: true });
  await page.reload();
  await synced(page);

  // Tab reaches its Reminder slot after Tags (Notes, Start Date, Deadline, Priority, Tags, Reminder)
  // and opens the picker; the choice shows in the slot, saved with the task.
  await newTask.click();
  await page.keyboard.type('Water the plants');
  // The new card's title has focus before Tab (slower machines take a moment).
  await expect(quick.getByLabel('Title', { exact: true })).toBeFocused();
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  await expect(page.getByLabel('Type a date and time')).toBeFocused();
  await page.getByLabel('Type a date and time').fill('tomorrow 9am');
  // The field's heading stays above it once something is typed.
  await expect(page.getByText('Type a date and time', { exact: true })).toBeVisible();
  await page.getByLabel('Type a date and time').press('Enter');
  await expect(quick.getByRole('button', { name: 'Tomorrow, 9:00 AM' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(quick).toHaveCount(0);
  await expect(page.locator('li.row', { hasText: 'Water the plants' }).getByLabel('Reminder: Tomorrow, 9:00 AM')).toBeVisible();
  expect(errors).toEqual([]);
});

test('A reminder ticked in Reminders completes its task, and Undo keeps it open', async ({ context, page }) => {
  const gh = await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Inbox');
  await addTask(page, 'Call the dentist');
  const row = page.locator('main li.row', { hasText: 'Call the dentist' });

  // The helper read the tick and wrote it to the gist; the next sync completes the task.
  const id = await gistTaskId(gh, 'Call the dentist');
  await addTicks(gh, [{ task: id, at: new Date(Date.now() - 60_000).toISOString() }]);
  await page.getByText(/^Synced /).click();
  await expect(page.getByText('Completed in Reminders: Call the dentist')).toBeVisible();
  await expect(row.getByRole('checkbox')).toBeChecked();

  // Undo, here with a mouse too, reopens it; the tick, read again at the next sync, doesn't complete it again.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row.getByRole('checkbox')).not.toBeChecked();
  await page.reload();
  await synced(page);
  await expect(row.getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByText('Completed in Reminders: Call the dentist')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('A Siri file left by a helper from before 1.27.0 adds nothing and shows no problem', async ({ context, page }) => {
  const gh = await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Inbox');
  await synced(page);

  // An old helper's inbox.json, days old, with a reminder waiting: the next sync leaves it alone.
  const today = toLocalDate(new Date());
  const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  await addCalendar(gh, { format: 1, from: today, to: today, calendars: [], events: [], reminders: true });
  await addInbox(gh, [{ id: '0193a4b2-7c11-7000-8000-000000000042', title: 'Buy milk', notes: '', at: old.toISOString() }], old);
  await page.getByText(/^Synced /).click();
  await synced(page);
  await expect(page.locator('main li.row', { hasText: 'Buy milk' })).toHaveCount(0);
  await expect(page.getByText(/Siri|Added from Reminders/)).toHaveCount(0);
  await openSettings(page, 'calendar');
  await expect(page.getByText(/Adding tasks/)).toHaveCount(0);
  expect(errors).toEqual([]);
});
