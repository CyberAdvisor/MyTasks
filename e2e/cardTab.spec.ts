/**
 * Task entry: in an open card, Tab goes title, notes, then the field buttons
 * in the bar's fixed order (Start Date, Deadline, Priority, Tags, Checklist,
 * Context; Reminder too while reminders are on), and back to the title, in
 * WebKit (Safari) too. Tab opens each field's picker as it reaches it, as in
 * Things, and Tab inside a picker moves on to the next; Space or Down opens
 * one too.
 * After a choice made with Return, focus is back on that field's button at
 * once, the card stays open and the task stays where it was until the card
 * closes. New Task and the + buttons open the same card; one closed with
 * nothing typed is taken back (FR-1.1).
 */
import { expect, test, type Page } from '@playwright/test';
import { addTask, connect, openList, watchErrors } from './app';
import { fakeGitHub } from './fakeGitHub';

/** Where focus is: "Title", a field's or button's name, or the picker it's in. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    if (el.matches('input.title, textarea.title')) return 'Title';
    const picker = el.closest('[data-popover]')?.getAttribute('data-popover');
    // A typing field is named by its visible heading, the label around it.
    const label = (el as HTMLInputElement).labels?.[0]?.textContent?.trim() || null;
    const name = el.getAttribute('aria-label') ?? label ?? el.getAttribute('placeholder') ?? el.textContent?.trim() ?? '';
    return picker ? `${picker}: ${name}` : name;
  });

/** Press Tab (or Shift+Tab) `n` times, collecting where focus lands. */
async function tabs(page: Page, n: number, key = 'Tab'): Promise<string[]> {
  const seen: string[] = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(key);
    await page.waitForTimeout(50); // a picker focuses its field on the next frame
    seen.push(await focused(page));
  }
  return seen;
}

/** The stops from the title: the bar's slots, in their fixed order. */
const CARD_STOPS = [
  'Notes',
  'Start Date: Type a date',
  'Deadline: Type a date',
  'Priority: None',
  'Tags: Find or create a tag',
  'Add checklist',
  'Context: Manage Contexts…', // no contexts yet, so no None
  'Title',
];

test('Tab opens each field in the fixed slot order; a choice puts focus straight back', async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Unscheduled');
  await addTask(page, 'Book flights');
  const row = (t: string) => page.locator('li.row', { hasText: t });
  const card = page.getByRole('group', { name: 'Edit task' });
  const panels = page.locator('[data-popover-panel]');

  // The stops, each picker opening as Tab reaches it and closing as Tab
  // leaves it, then round; Shift+Tab goes back the same way.
  await page.getByText('Book flights', { exact: true }).dblclick();
  await page.getByLabel('Title', { exact: true }).focus();
  expect(await tabs(page, 8)).toEqual(CARD_STOPS);
  await expect(panels).toHaveCount(0);
  expect(await tabs(page, 1, 'Shift+Tab')).toEqual(['Context: Manage Contexts…']);
  await expect(panels).toHaveCount(1);
  expect(await tabs(page, 1, 'Shift+Tab')).toEqual(['Add checklist']);
  await expect(panels).toHaveCount(0);
  expect(await tabs(page, 1, 'Shift+Tab')).toEqual(['Tags: Find or create a tag']);
  // Escape closes the picker with focus back on its field; Space opens it
  // again, and so does Down.
  await page.keyboard.press('Escape');
  await expect(panels).toHaveCount(0);
  await expect.poll(() => focused(page)).toBe('Tags: Tags');
  await page.keyboard.press('Space');
  await expect.poll(() => focused(page)).toBe('Tags: Find or create a tag');
  await page.keyboard.press('Escape');
  await expect.poll(() => focused(page)).toBe('Tags: Tags');
  await page.keyboard.press('ArrowDown');
  await expect(panels).toHaveCount(1);
  await page.keyboard.press('Escape');

  // Every slot keeps its place when set: a deadline shows in the second slot.
  const slots = () => card.locator('.bar .slots > [data-popover] > button, .bar .slots > button').evaluateAll((els) => els.map((e) => e.getAttribute('title')));
  const order = ['Start Date', 'Deadline', 'Priority', 'Tags', 'Checklist', 'Context'];
  expect(await slots()).toEqual(order);
  await card.getByRole('button', { name: 'Deadline', exact: true }).click();
  await page.getByLabel('Type a date', { exact: true }).fill('fri');
  await page.keyboard.press('Enter');
  await expect(card.getByRole('button', { name: /^Deadline: / })).toBeVisible();
  expect(await slots()).toEqual(order);
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);

  // A new task, made with N in the Inbox: a typed start date keeps the card
  // open there, with focus at once on the same slot, now showing the date;
  // the task moves when the card closes.
  await openList(page, 'Inbox');
  // Wait for the Inbox to open: opening a page closes any card, so an N pressed
  // before then makes a card that the page change closes at once.
  await expect(page).toHaveURL(/#\/inbox$/);
  await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();
  await page.keyboard.press('n');
  await page.keyboard.type('Pack bags');
  // The new card's title has focus before Tab (slower machines take a moment).
  await expect(card.getByLabel('Title', { exact: true })).toBeFocused();
  expect(await tabs(page, 2)).toEqual(['Notes', 'Start Date: Type a date']);
  await page.keyboard.type('tom');
  await page.keyboard.press('Enter');
  // Focus is back on the Start Date slot at once, never on the page, and the
  // slot shows the date once it is saved.
  expect(await focused(page)).toMatch(/^Start Date: (Start Date|Tomorrow)$/);
  await expect.poll(() => focused(page)).toBe('Start Date: Tomorrow');
  await expect(card).toBeVisible();
  expect(await tabs(page, 1)).toEqual(['Deadline: Type a date']);
  // Escape closes the picker first, then the card.
  await page.keyboard.press('Escape');
  await expect.poll(() => focused(page)).toBe('Deadline: Deadline');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  // Closed in the Inbox, it stays there under the bar.
  await expect(page.getByRole('status').filter({ hasText: '1 task moved out of the Inbox' })).toBeVisible();
  await expect(row('Pack bags')).toBeVisible();

  // The toolbar's New Task opens the same card, title focused, with the same stops.
  await page.getByRole('toolbar', { name: 'Actions' }).getByRole('button', { name: 'New Task' }).click();
  await expect(card.getByLabel('Title', { exact: true })).toBeFocused();
  expect(await tabs(page, 8)).toEqual(CARD_STOPS);

  expect(errors).toEqual([]);
});

test('New Task closed with nothing typed is taken back; anything typed is kept (FR-1.1)', async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Inbox');
  const card = page.getByRole('group', { name: 'Edit task' });
  const newTask = page.getByRole('toolbar', { name: 'Actions' }).getByRole('button', { name: 'New Task' });
  const rows = page.locator('main li.row');

  // Escape and a click outside, with nothing typed: no task is left.
  await newTask.click();
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(rows).toHaveCount(0);
  await newTask.click();
  await expect(card).toBeVisible();
  await page.getByRole('heading', { name: 'Inbox' }).click();
  await expect(card).toHaveCount(0);
  await expect(rows).toHaveCount(0);
  // Nothing to undo: the taken-back tasks left no step.
  await page.keyboard.press('ControlOrMeta+z');
  await expect(rows).toHaveCount(0);

  // Escape keeps what was typed, notes alone included.
  await newTask.click();
  await card.getByLabel('Notes').click();
  await page.keyboard.type('Only a note');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(rows).toHaveCount(1);
  await newTask.click();
  await page.keyboard.type('Call the plumber');
  await page.locator('main').click({ position: { x: 5, y: 5 } });
  await expect(card).toHaveCount(0);
  await expect(rows.filter({ hasText: 'Call the plumber' })).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('Cmd/Ctrl+Return saves and closes the card from the notes and a checklist item', async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Unscheduled');
  await addTask(page, 'Call the bank');
  const card = page.getByRole('group', { name: 'Edit task' });

  // From the notes: what was typed is saved, and the card closes.
  await page.getByText('Call the bank', { exact: true }).dblclick();
  await card.getByLabel('Notes').click();
  await page.keyboard.type('Ask about the limit');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(card).toHaveCount(0);

  // From a checklist item: no new empty item is added on the way.
  await page.getByText('Call the bank', { exact: true }).dblclick();
  await expect(card.getByText('Ask about the limit')).toBeVisible();
  await card.getByRole('button', { name: 'Add checklist' }).click();
  // The new item is stored first, then focused.
  await expect(card.getByLabel('Checklist item')).toBeFocused();
  await page.keyboard.type('Card number');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(card).toHaveCount(0);
  await page.getByText('Call the bank', { exact: true }).dblclick();
  await expect(card.getByLabel('Checklist item')).toHaveCount(1);
  await expect(card.getByLabel('Checklist item')).toHaveValue('Card number');

  expect(errors).toEqual([]);
});

test("a field picker is titled with the field's name and points at its button, which is highlighted", async ({ context, page }) => {
  await fakeGitHub(context);
  const errors = watchErrors(page);
  await connect(page);
  await openList(page, 'Unscheduled');
  await addTask(page, 'Book flights');
  await page.getByText('Book flights', { exact: true }).dblclick();
  const card = page.getByRole('group', { name: 'Edit task' });
  for (const field of ['Start Date', 'Deadline', 'Priority']) {
    const button = card.getByRole('button', { name: field, exact: true });
    await button.click();
    const panel = page.getByRole('dialog', { name: field });
    await expect(panel.locator('.sheet-title')).toBeVisible();
    await expect(panel.locator('.sheet-title')).toHaveText(field);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button).not.toHaveCSS('box-shadow', 'none');
    // The arrow's tip sits under the middle of the button.
    const [b, a] = [await button.boundingBox(), await panel.locator('.arrow').boundingBox()];
    expect(Math.abs(a!.x + a!.width / 2 - (b!.x + b!.width / 2))).toBeLessThan(4);
    if (field !== 'Priority') {
      // The typing field's heading shows, and stays once something is typed.
      const heading = panel.getByText('Type a date', { exact: true });
      await expect(heading).toBeVisible();
      await panel.getByLabel('Type a date', { exact: true }).fill('fri');
      await expect(heading).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  }
  expect(errors).toEqual([]);
});
