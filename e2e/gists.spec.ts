/**
 * Several gists on a device (FR-19.11, FR-19.14 to FR-19.16), in a real
 * browser: Add Gist… with its name required, the gist band and its switcher,
 * switching with nothing leaking between gists, Rename…, and disconnecting
 * one gist. Each gist has its own task database and syncs only its own file.
 */
import { expect, test, type Page } from '@playwright/test';
import { GIST_NAME, PASSPHRASE, TOKEN, addTask, connect, openList, synced, watchErrors, openSettings } from './app';
import { fakeGitHub, FakeGitHub } from './fakeGitHub';
import { deriveKey, newSalt, parseEnvelope, seal, unseal } from '../src/lib/sync/crypto';

const band = (page: Page) => page.getByRole('navigation', { name: 'Lists' }).getByRole('button', { name: /^Gist: / });

/** Wait for the app to start again after a switch. */
async function started(page: Page): Promise<void> {
  await expect(page.getByRole('navigation', { name: 'Lists' })).toBeVisible({ timeout: 30_000 });
  await synced(page);
}


/** Add Gist… from Settings: a new gist with this name and colour; the app starts again on it. */
async function addNewGist(page: Page, name: string, colour: string): Promise<void> {
  await openSettings(page, 'sync');
  await page.getByRole('button', { name: 'Add Gist…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Gist' });
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await dialog.getByLabel('Passphrase', { exact: true }).fill('a second passphrase');
  await dialog.getByLabel('Confirm passphrase').fill('a second passphrase');
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByRole('radio', { name: colour }).check();
  await dialog.getByRole('button', { name: 'Add Gist' }).click();
  // The app starts again on the new gist.
  await expect(dialog).toBeHidden({ timeout: 30_000 });
  await started(page);
}

test('add, switch, rename and disconnect gists, keeping their tasks apart', async ({ context, page }) => {
  const errors = watchErrors(page);
  const gh = await fakeGitHub(context);
  await connect(page);
  await synced(page);
  const first = [...gh.gists.keys()][0];
  // One gist: no band.
  await expect(band(page)).toHaveCount(0);
  await openList(page, 'Inbox');
  await addTask(page, 'Only in the first');
  await synced(page);

  // Add Gist… from Settings: a new gist, with a name required.
  await openSettings(page, 'sync');
  await page.getByRole('button', { name: 'Add Gist…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Gist' });
  await expect(dialog.getByRole('radio', { name: /Create a new gist/ })).toBeChecked();
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(dialog.getByText('Use a different passphrase from your other gists.')).toBeVisible();
  await dialog.getByLabel('Passphrase', { exact: true }).fill('a second passphrase');
  await dialog.getByLabel('Confirm passphrase').fill('a second passphrase');
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await dialog.getByRole('button', { name: 'Add Gist' }).click();
  await expect(dialog.getByRole('alert')).toHaveText(/Enter a name/);
  await dialog.getByLabel('Name').fill('personal');
  await dialog.getByRole('button', { name: 'Add Gist' }).click();
  await expect(dialog.getByRole('alert')).toHaveText(/already used on this device/);
  await dialog.getByLabel('Name').fill('Work');
  await dialog.getByRole('radio', { name: 'Teal' }).check();
  const firstFile = gh.file(first);
  await dialog.getByRole('button', { name: 'Add Gist' }).click();

  // The app starts again on Work: its band, in teal, and none of the first gist's tasks.
  await started(page);
  await expect(band(page)).toHaveAccessibleName('Gist: Work. Switch gist');
  await expect(band(page)).toHaveClass(/gist-teal/);
  const second = [...gh.gists.keys()].find((id) => id !== first)!;
  await openList(page, 'Inbox');
  await expect(page.getByText('Only in the first')).toBeHidden();
  const secondFile = gh.file(second);
  await addTask(page, 'Only in Work');
  await expect.poll(() => gh.file(second), { timeout: 15_000 }).not.toBe(secondFile);
  expect(gh.file(first)).toBe(firstFile);

  // The switcher from the keyboard: Down opens it on the first other gist; Escape closes it.
  await band(page).focus();
  await page.keyboard.press('ArrowDown');
  const menu = page.getByRole('menu', { name: 'Switch gist' });
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await expect(menu.getByRole('menuitem')).toHaveText(['Personal', 'Add Gist…', 'Manage Gists…']);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(band(page)).toBeFocused();

  // Switch back with a click: the first gist's tasks, and none of Work's.
  await band(page).click();
  await menu.getByRole('menuitem', { name: 'Personal' }).click();
  await started(page);
  await expect(band(page)).toHaveAccessibleName('Gist: Personal. Switch gist');
  await openList(page, 'Inbox');
  await expect(page.getByText('Only in the first')).toBeVisible();
  await expect(page.getByText('Only in Work')).toBeHidden();

  // Rename… the open gist; Settings lists both, the open one marked.
  await openSettings(page, 'sync');
  const gists = page.getByRole('list', { name: 'Your Gists' });
  await expect(gists.getByRole('listitem')).toHaveText([/Personal\s*Open\s*Rename…/, /Work\s*Switch/]);
  await gists.getByRole('button', { name: 'Rename…' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename Gist' });
  await rename.getByLabel('Name').fill('Personal');
  await rename.getByRole('radio', { name: 'Red' }).check();
  await rename.getByRole('button', { name: 'Rename' }).click();
  await expect(band(page)).toHaveAccessibleName('Gist: Personal. Switch gist');
  await expect(band(page)).toHaveClass(/gist-red/);

  // Disconnect This Gist removes only Personal: the app starts again on Work, the band hidden.
  await page.getByRole('button', { name: 'Disconnect This Gist' }).click();
  await page.getByRole('dialog', { name: /Disconnect “Personal”/ }).getByRole('button', { name: 'Disconnect' }).click();
  await started(page);
  await expect(band(page)).toHaveCount(0);
  await openList(page, 'Inbox');
  await expect(page.getByText('Only in Work')).toBeVisible();
  await openSettings(page, 'sync');
  await expect(page.getByRole('list', { name: 'Your Gists' }).getByRole('listitem')).toHaveText([/Work\s*Open/]);
  await expect(page.getByRole('button', { name: 'Disconnect This Device' })).toBeVisible();

  // Disconnecting the last gist returns to Setup on the first database (v1.11.4)...
  await page.getByRole('button', { name: 'Disconnect This Device' }).click();
  await page.getByRole('dialog', { name: 'Disconnect this device?' }).getByRole('button', { name: 'Disconnect' }).click();
  await expect(page.getByLabel('Personal access token')).toBeVisible({ timeout: 30_000 });
  // Read once the reload after Disconnect has settled.
  await expect(async () => expect(await page.evaluate(() => localStorage.getItem('mytasks.activeDb'))).toBeNull()).toPass();
  // ...so Setup with the first gist, then Add Gist… with Work, brings Work back with its tasks.
  await page.getByLabel('Personal access token').fill(TOKEN);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Connect' }).click();
  await page.locator(`input[value="${first}"]`).check();
  await page.getByRole('button', { name: 'Use This Gist' }).click();
  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await page.getByRole('button', { name: 'Unlock' }).click();
  await started(page);
  await openSettings(page, 'sync');
  await page.getByRole('button', { name: 'Add Gist…' }).click();
  const again = page.getByRole('dialog', { name: 'Add Gist' });
  await again.locator(`input[value="${second}"]`).check();
  await again.getByRole('button', { name: 'Continue' }).click();
  await again.getByLabel('Passphrase', { exact: true }).fill('a second passphrase');
  await again.getByRole('button', { name: 'Unlock' }).click();
  await again.getByRole('button', { name: 'Add Gist' }).click();
  await started(page);
  await expect(band(page)).toHaveAccessibleName('Gist: Work. Switch gist');
  await openList(page, 'Inbox');
  await expect(page.getByText('Only in Work')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Change Token in one gist also changes it for the device’s other gists that used it (v1.11.5)', async ({ context, page }) => {
  const errors = watchErrors(page);
  const gh = await fakeGitHub(context);
  await connect(page);
  await synced(page);
  await addNewGist(page, 'Work', 'Teal');
  await openSettings(page, 'sync');
  await page.getByRole('button', { name: 'Change Token' }).click();
  gh.tokens.set('new', 'gist');
  const dialog = page.getByRole('dialog', { name: 'Change Token' });
  await expect(dialog.getByText('It’s used for every gist connected on this device that used the old one.')).toBeVisible();
  await dialog.getByLabel('Personal access token').fill('new');
  await dialog.getByRole('button', { name: 'Change Token' }).click();
  await expect(dialog).toBeHidden();
  // The old token stops working; the first gist syncs with the new one.
  gh.tokens.delete(TOKEN);
  await band(page).click();
  await page.getByRole('menu', { name: 'Switch gist' }).getByRole('menuitem', { name: 'Personal' }).click();
  await started(page);
  await expect(band(page)).toHaveAccessibleName('Gist: Personal. Switch gist');
  expect(errors).toEqual([]);
});

test('Change Passphrase needs only the new one; a change elsewhere says when and where (1.28.1)', async ({ context, page }) => {
  const errors = watchErrors(page);
  const gh = await fakeGitHub(context);
  await connect(page);
  await synced(page);
  await openSettings(page, 'sync');
  await page.getByRole('button', { name: 'Change Passphrase' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change Passphrase' });
  await expect(dialog.getByLabel('Current passphrase')).toHaveCount(0);
  await dialog.getByLabel('New passphrase', { exact: true }).fill('second long passphrase');
  await dialog.getByLabel('Confirm new passphrase').fill('second long passphrase');
  await dialog.getByRole('button', { name: 'Change Passphrase' }).click();
  await expect(dialog).toBeHidden({ timeout: 15_000 });
  // Another device changes it again, from an iPhone: the tasks under a third passphrase,
  // and its note sealed with the key this device holds.
  const [id] = [...gh.gists.keys()];
  const env = parseEnvelope(gh.file(id)!)!;
  const held = await deriveKey('second long passphrase', env.kdf.salt);
  const salt = newSalt();
  const next = await seal(await deriveKey('third long passphrase', salt), { salt, iterations: 600_000 }, await unseal(held, env), new Date().toISOString());
  const note = await seal(held, env.kdf, JSON.stringify({ format: 1, changedAt: new Date().toISOString(), device: 'iphone' }), new Date().toISOString(), 'mytasks-change');
  Object.assign(gh.gists.get(id)!.files, { 'mytasks.json': { content: JSON.stringify(next) }, 'passphrase.json': { content: JSON.stringify(note) } });
  await page.getByRole('button', { name: 'Sync Now', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(/The passphrase was changed on an iPhone, today at .+\. Enter the new passphrase/);
  await page.getByRole('button', { name: 'Enter New Passphrase' }).click();
  const enter = page.getByRole('dialog', { name: 'Enter New Passphrase' });
  await expect(enter.getByText(/^The passphrase was changed on an iPhone, today at /)).toBeVisible();
  await enter.getByLabel('Passphrase').fill('third long passphrase');
  await enter.getByRole('button', { name: 'Enter New Passphrase' }).click();
  await expect(enter).toBeHidden({ timeout: 15_000 });
  await synced(page);
  expect(errors).toEqual([]);
});

/** A gist made before Setup asked for names: no name in its settings or description. */
async function unnamedGist(gh: FakeGitHub): Promise<string> {
  const salt = newSalt();
  const key = await deriveKey(PASSPHRASE, salt);
  const tables = Object.fromEntries(['areas', 'projects', 'headings', 'todos', 'checklistItems', 'tags', 'contexts', 'savedSearches'].map((t) => [t, []]));
  const list = { app: 'mytasks', schema: 15, tables, settings: [] };
  return gh.add({ 'mytasks.json': JSON.stringify(await seal(key, { salt, iterations: 600_000 }, JSON.stringify(list), '2026-10-03T19:40:00.000Z')) });
}

test('Setup names a new gist, names one that has none once, and lists gists by name (FR-19.2)', async ({ browser }) => {
  // A new gist is named at Setup, and its description carries the name.
  const fresh = new FakeGitHub();
  const c = await browser.newContext();
  await fakeGitHub(c, fresh);
  const newPage = await c.newPage();
  await connect(newPage);
  await expect.poll(() => [...fresh.gists.values()][0]?.description).toBe(`My Tasks · ${GIST_NAME}`);
  await c.close();

  // A gist with no name: named after its passphrase, the name required.
  const gh = new FakeGitHub();
  const old = await unnamedGist(gh);
  const first = await browser.newContext();
  await fakeGitHub(first, gh);
  const a = await first.newPage();
  const errors = watchErrors(a);
  await a.goto('/app/');
  await a.getByLabel('Personal access token').fill(TOKEN);
  await a.getByRole('checkbox').check();
  await a.getByRole('button', { name: 'Connect' }).click();
  await a.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await a.getByRole('button', { name: 'Unlock' }).click();
  await expect(a.getByRole('heading', { name: 'Name this gist' })).toBeVisible({ timeout: 30_000 });
  await expect(a.getByText('This gist has no name yet.')).toBeVisible();
  await a.getByRole('button', { name: 'Connect' }).click();
  await expect(a.getByRole('alert')).toContainText('Enter a name.');
  await a.getByLabel('Name', { exact: true }).fill('Home');
  await a.getByRole('radio', { name: 'Green' }).check();
  await a.getByRole('button', { name: 'Connect' }).click();
  await started(a);
  await expect.poll(() => gh.gists.get(old)!.description).toBe('My Tasks · Home');
  // A second gist, from Add Gist….
  await addNewGist(a, 'Work', 'Teal');
  expect(errors).toEqual([]);

  // Another device lists both by name, and a named gist connects with no name step.
  const second = await browser.newContext();
  await fakeGitHub(second, gh);
  const b = await second.newPage();
  await b.goto('/app/');
  await b.getByLabel('Personal access token').fill(TOKEN);
  await b.getByRole('checkbox').check();
  await b.getByRole('button', { name: 'Connect' }).click();
  const choices = b.locator('label.choice');
  await expect(choices).toHaveCount(2);
  await expect(choices.locator('.gist-name')).toHaveText(['Work', 'Home']);
  await b.locator(`input[value="${old}"]`).check();
  await b.getByRole('button', { name: 'Use This Gist' }).click();
  await b.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await b.getByRole('button', { name: 'Unlock' }).click();
  await started(b);
  await expect(b.getByRole('heading', { name: 'Name this gist' })).toHaveCount(0);
});
