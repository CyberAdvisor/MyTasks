/**
 * Import (FR-12.6; v1.4.0) in a real browser: the website's sample file,
 * with its repeating project (FR-4.6, v1.6.2), a Todoist export
 * (FR-12.13, v1.12.0) and an OmniFocus plain-text export (FR-12.17,
 * v1.19.0), through Settings › Import…, the preview, what it adds, and one
 * Undo taking it all back.
 */
import { expect, test } from '@playwright/test';
import { connect, openList, pickImportFile as pick, watchErrors } from './app';
import { fakeGitHub } from './fakeGitHub';
import { TODOIST_EXPORT } from '../tests/fixtures/todoistExport';
import { OMNIFOCUS_EXPORT } from '../tests/fixtures/omnifocusExport';

test.beforeEach(async ({ page, context }) => {
  await fakeGitHub(context);
  await connect(page);
});

test('imports the sample after a preview, and one Undo takes it back', async ({ page }) => {
  const errors = watchErrors(page);
  // Before the sample's dates (its weekly project starts Fri, Dec 4, 2026), so no copy is made on import.
  await page.clock.setFixedTime(new Date('2026-11-30T09:00:00'));
  await page.reload();
  // The website's sample, as the build serves it.
  const sample = await (await page.request.get('/assets/import/mytasks-import-sample.csv')).text();
  await pick(page, 'sample.csv', sample);
  const dialog = page.getByRole('dialog', { name: 'Import “sample.csv”?' });
  await expect(dialog).toContainText('It holds 11 tasks, 2 projects, 2 headings, 2 areas and 3 checklist items.');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Import From Other Apps' }).getByRole('status')).toContainText(/^Imported 11 tasks, 2 projects/);

  const lists = page.getByRole('navigation', { name: 'Lists' });
  await expect(lists.getByText('Kitchen refresh')).toBeVisible();
  await openList(page, 'Kitchen refresh');
  const headings = page.getByRole('textbox', { name: 'Heading title' });
  await expect(headings.first()).toHaveValue('Choose');
  await expect(headings.nth(1)).toHaveValue('Do');
  await expect(page.getByText('Pick a cabinet colour', { exact: true })).toBeVisible();
  // The repeating project comes in as its template.
  await openList(page, 'Weekly review');
  await expect(page.getByRole('note')).toContainText('template of a repeating project');
  await expect(page.getByText('Plan next week', { exact: true })).toBeVisible();

  await page.keyboard.press('ControlOrMeta+z');
  await expect(lists.getByText('Kitchen refresh')).toHaveCount(0);
  await expect(lists.getByText('Home', { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a file with a problem names the row and changes nothing', async ({ page }) => {
  await pick(page, 'bad.csv', 'type,title,priority\ntask,Fine,\ntask,Too high,9');
  const section = page.getByRole('region', { name: 'Import From Other Apps' });
  await expect(section.getByRole('alert')).toContainText('Row 3: priority should be 1, 2, 3, 4 or 5. Nothing was imported.');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a file over 5 MB is refused before it is read (v1.16.2)', async ({ page }) => {
  await pick(page, 'huge.csv', 'type,title\n' + 'task,A task\n'.repeat(450_000));
  const section = page.getByRole('region', { name: 'Import From Other Apps' });
  await expect(section.getByRole('alert')).toContainText('This file is too large to import. Nothing was imported.');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('imports a Todoist export, then an OmniFocus one, each after a preview naming it, one Undo taking each back (v1.12.0, v1.19.0)', async ({ page }) => {
  const errors = watchErrors(page);
  // A real Todoist export, its author's name and id replaced.
  await pick(page, 'Claude test – delete me.csv', TODOIST_EXPORT);
  const dialog = page.getByRole('dialog', { name: 'Import “Claude test – delete me.csv”?' });
  await expect(dialog).toContainText('It holds 5 tasks, 1 project and 1 heading.');
  await expect(dialog).toContainText('Read as a Todoist export: the project “Claude test – delete me”, with no area.');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();

  const lists = page.getByRole('navigation', { name: 'Lists' });
  await openList(page, 'Claude test – delete me');
  await expect(page.getByRole('textbox', { name: 'Heading title' }).first()).toHaveValue('Section A');
  await expect(page.getByText('Sub-task one', { exact: true })).toBeVisible();
  // "every 1st": on the 1st of a month its copy for today shows beside the template.
  await expect(page.getByText('Pay rent', { exact: true }).first()).toBeVisible();

  await page.keyboard.press('ControlOrMeta+z');
  await expect(lists.getByText('Claude test – delete me')).toHaveCount(0);

  // A real OmniFocus plain-text export, a .txt file.
  await pick(page, 'OmniFocus export test.txt', OMNIFOCUS_EXPORT);
  const omni = page.getByRole('dialog', { name: 'Import “OmniFocus export test.txt”?' });
  await expect(omni).toContainText('Read as an OmniFocus export: 3 projects, with no area.');
  await expect(omni).toContainText('Left out: 2 completed or dropped items.');
  await expect(omni).toContainText('add the tag Sequential under Settings › Lists and priorities › Sequential Projects');
  await omni.getByRole('button', { name: 'Import', exact: true }).click();
  await openList(page, 'Claude test project');
  await expect(page.getByRole('textbox', { name: 'Heading title' }).first()).toHaveValue('Has subtasks');
  await expect(page.getByText('Due and deferred', { exact: true })).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(lists.getByText('Claude test project')).toHaveCount(0);
  expect(errors).toEqual([]);
});
