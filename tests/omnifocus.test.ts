/**
 * Importing OmniFocus's plain-text export (FR-12.17): recognising the file,
 * its items becoming Import's own rows (projects with no area, action groups
 * as headings, deeper items as tasks naming their parent, dates, tags,
 * Flagged and Sequential, repeats), what's left out or kept as text, and
 * the import itself. The fixture is a real export of a test folder.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/lib/db/database';
import * as repo from '../src/lib/db/repo';
import { clearUndo, undo } from '../src/lib/db/history';
import { readRows, type ImportRow } from '../src/lib/import/rows';
import { prepareImport } from '../src/lib/import';
import { convertOmniFocus, isOmniFocusExport, readDay, readRepeat, readTags, splitMarks } from '../src/lib/import/omnifocus';
import TEMPLATE from '../site/assets/import/mytasks-import-template.csv?raw';
import SAMPLE from '../site/assets/import/mytasks-import-sample.csv?raw';
import { OMNIFOCUS_EXPORT as EXPORT } from './fixtures/omnifocusExport';
import { TODOIST_EXPORT } from './fixtures/todoistExport';

const FILE = 'OmniFocus export test.txt';

/** The text's rows, read through Import's own checks. */
const rowsOf = (text = EXPORT) => readRows(convertOmniFocus(text).table);
const row = (rows: ImportRow[], title: string) => rows.find((r) => r.title === title)!;
/** A one-project export holding these task lines (each `- ` line gets OmniFocus's two marks). */
const oneProject = (...tasks: string[]) =>
  `- Project @parallel(true) @autodone(false)\n${tasks.map((t) => `\t- ${t} @parallel(true) @autodone(false)`).join('\n')}\n`;

beforeEach(async () => {
  await db.delete();
  await db.open();
  clearUndo();
});

describe('recognising an export', () => {
  it('knows OmniFocus’s plain-text export, and not a CSV file', () => {
    expect(isOmniFocusExport(EXPORT)).toBe(true);
    expect(isOmniFocusExport(TEMPLATE)).toBe(false);
    expect(isOmniFocusExport(SAMPLE)).toBe(false);
    expect(isOmniFocusExport(TODOIST_EXPORT)).toBe(false);
    expect(isOmniFocusExport('- a plain list\n- of lines\n')).toBe(false);
  });

  it('takes the marks off the end of a line, leaving an @ inside the title', () => {
    const { title, marks } = splitMarks('Email sam@example.com about it @parallel(true) @flagged @tags(A, B : C)');
    expect(title).toBe('Email sam@example.com about it');
    expect([...marks]).toEqual([
      ['tags', 'A, B : C'],
      ['flagged', ''],
      ['parallel', 'true'],
    ]);
  });

  it('reads days, dropping the time, and tag paths', () => {
    expect(readDay('2026-12-10 17:00')).toBe('2026-12-10');
    expect(readDay('2026-12-10')).toBe('2026-12-10');
    expect(readDay('2026-02-30 09:00')).toBeNull();
    expect(readDay('next week')).toBeNull();
    expect(readTags('Claude test tag, Claude test tag : Child tag, A/B; C')).toEqual(['Claude test tag', 'Claude test tag/Child tag', 'A-B- C']);
  });
});

describe('the export’s items', () => {
  it('makes each open top-level item a project with no area, an on-hold one coming in empty', () => {
    const c = convertOmniFocus(EXPORT);
    expect(c.projects).toEqual(['Claude test project', 'Claude test list', 'Claude test on hold']);
    const rows = rowsOf();
    const project = row(rows, 'Claude test project');
    expect(project.type).toBe('project');
    expect(project.area).toBeNull();
    expect(project.notes).toBe('Project note');
    expect(project.deadline).toBe('2026-12-20');
    expect(rows.filter((r) => r.parentId === row(rows, 'Claude test on hold').id)).toHaveLength(0);
    expect(row(rows, 'Single action').parentId).toBe(row(rows, 'Claude test list').id);
  });

  it('tags a sequential project Sequential and a flagged task Flagged, reading nested tags', () => {
    const rows = rowsOf();
    expect(row(rows, 'Claude test project').tags).toEqual([['Sequential']]);
    expect(row(rows, 'Claude test list').tags).toEqual([]);
    expect(row(rows, 'Due and deferred').tags).toEqual([['Claude test tag'], ['Claude test tag', 'Child tag'], ['Flagged']]);
    expect(convertOmniFocus(EXPORT).sequential).toBe(true);
  });

  it('reads the defer date as the start, the due date as the deadline, and keeps the note and estimate', () => {
    const task = row(rowsOf(), 'Due and deferred');
    expect(task.start).toBe('date');
    expect(task.startDate).toBe('2026-12-05');
    expect(task.deadline).toBe('2026-12-10');
    expect(task.notes).toBe('A note, with a comma and "quotes"\nand a second line\n\nOmniFocus estimate: 30m');
  });

  it('prefers the planned date as the start, keeping the defer date as text', () => {
    expect(row(rowsOf(), 'Planned date').startDate).toBe('2026-12-08');
    const both = row(rowsOf(oneProject('Both @defer(2026-12-01 08:00) @planned(2026-12-03 10:00)')), 'Both');
    expect(both.startDate).toBe('2026-12-03');
    expect(both.notes).toBe('OmniFocus defer date: 2026-12-01');
  });

  it('makes an action group a heading with its tasks under it', () => {
    const rows = rowsOf();
    const heading = row(rows, 'Has subtasks');
    expect(heading.type).toBe('heading');
    expect(row(rows, 'Subtask one').parentId).toBe(heading.id);
    expect(row(rows, 'Subtask two').parentId).toBe(heading.id);
  });

  it('keeps a group’s own details in its first task’s notes, and names a deeper item’s parent', () => {
    const text =
      '- Project @parallel(true) @autodone(false)\n' +
      '\t- Group @parallel(true) @autodone(false) @flagged @due(2026-12-20 17:00)\n\t\tGroup words\n' +
      '\t\t- First @parallel(true) @autodone(false)\n' +
      '\t\t\t- Deeper @parallel(true) @autodone(false)\n' +
      '\t\t- Second @parallel(true) @autodone(false)\n';
    const rows = rowsOf(text);
    const heading = row(rows, 'Group');
    expect(row(rows, 'First').notes).toBe('Group note: Group words\n\nGroup due date: 2026-12-20\n\nGroup tags: Flagged');
    expect(row(rows, 'Deeper').parentId).toBe(heading.id);
    expect(row(rows, 'Deeper').notes).toBe('Sub-task of: First');
    expect(row(rows, 'Second').notes).toBe('');
    expect(rows.map((r) => r.title)).toEqual(['Project', 'Group', 'First', 'Deeper', 'Second']);
  });

  it('leaves out completed and dropped items, with what’s under them, and counts them', () => {
    const c = convertOmniFocus(EXPORT);
    expect(c.leftOut).toBe(2);
    const titles = rowsOf().map((r) => r.title);
    expect(titles).not.toContain('Completed task');
    expect(titles).not.toContain('Dropped task');
    const group = convertOmniFocus(
      '- P @parallel(true) @autodone(false)\n\t- Done group @parallel(true) @autodone(false) @done(2026-12-01 09:00)\n\t\t- Inside @parallel(true) @autodone(false)\n',
    );
    expect(group.leftOut).toBe(2);
  });

  it('keeps a note’s own bulleted lines in the note', () => {
    const text = '- P @parallel(true) @autodone(false)\n\t- Task @parallel(true) @autodone(false)\n\t\tTo buy:\n\t\t- milk\n\t\t- bread\n';
    const rows = rowsOf(text);
    expect(rows.map((r) => r.title)).toEqual(['P', 'Task']);
    expect(row(rows, 'Task').notes).toBe('To buy:\n- milk\n- bread');
  });

  it('keeps a date it can’t read as text, and counts it', () => {
    const c = convertOmniFocus(oneProject('Odd @due(sometime)'));
    expect(c.unreadable).toBe(1);
    expect(row(readRows(c.table), 'Odd').notes).toBe('OmniFocus due date: sometime');
  });
});

describe('repeats', () => {
  it('reads the fixture’s weekly repeat, counted from completion, first on its due date', () => {
    const task = row(rowsOf(), 'Repeats weekly');
    expect(task.repeat).toMatchObject({ mode: 'afterCompletion', unit: 'week', interval: 1, weekdays: [], deadlineDays: 0 });
    expect(task.repeatFirst).toBe('2026-12-07');
    expect(task.deadline).toBeNull();
  });

  it('reads regular repeats into Import’s repeat columns', () => {
    expect(readRepeat('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR', 'fixed')).toMatchObject({ repeat: 'regularly', repeat_every: '2', repeat_unit: 'week', repeat_weekdays: 'mon;fri' });
    expect(readRepeat('FREQ=MONTHLY;BYDAY=2TU', 'fixed')).toMatchObject({ repeat_unit: 'month', repeat_month_day: '2nd tue' });
    expect(readRepeat('FREQ=MONTHLY;BYMONTHDAY=-1', 'fixed')).toMatchObject({ repeat_month_day: 'last' });
    expect(readRepeat('FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=15;COUNT=4', 'fixed')).toMatchObject({ repeat_unit: 'year', repeat_month: 'mar', repeat_month_day: '15', repeat_ends_after: '4' });
    expect(readRepeat('FREQ=DAILY;UNTIL=20270101T000000Z', 'fixed')).toMatchObject({ repeat_unit: 'day', repeat_ends_on: '2027-01-01' });
    expect(readRepeat('FREQ=DAILY', 'start-after-completion')).toMatchObject({ repeat: 'after_completion', repeat_unit: 'day' });
  });

  it('starts a repeat’s copies as early as the defer date was before the due date', () => {
    const task = row(rowsOf(oneProject('Rent @defer(2026-12-28 08:00) @due(2027-01-01 17:00) @repeat-rule(FREQ=MONTHLY;BYMONTHDAY=1) @repeat-method(fixed)')), 'Rent');
    expect(task.repeatFirst).toBe('2027-01-01');
    expect(task.repeat).toMatchObject({ mode: 'fixed', unit: 'month', deadlineDays: 4 });
    expect(task.startDate).toBeNull();
  });

  it('keeps a repeat it can’t follow, and a project’s repeat, as text', () => {
    expect(readRepeat('FREQ=HOURLY', 'fixed')).toBeNull();
    expect(readRepeat('FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU', 'fixed')).toBeNull();
    const c = convertOmniFocus(oneProject('Odd @repeat-rule(FREQ=MINUTELY) @repeat-method(fixed)'));
    expect(c.unreadable).toBe(1);
    expect(row(readRows(c.table), 'Odd').notes).toBe('OmniFocus repeat: FREQ=MINUTELY');
    const project = row(rowsOf('- Weekly review @parallel(true) @autodone(false) @repeat-rule(FREQ=WEEKLY) @repeat-method(fixed)\n'), 'Weekly review');
    expect(project.repeat).toBeNull();
    expect(project.notes).toBe('OmniFocus repeat: FREQ=WEEKLY');
  });
});

describe('importing', () => {
  it('previews and imports an OmniFocus export, and one Undo takes it back', async () => {
    const prepared = await prepareImport([{ name: FILE, text: EXPORT }]);
    expect(prepared.omnifocus).toEqual({ projects: ['Claude test project', 'Claude test list', 'Claude test on hold'], leftOut: 2, unreadable: 0, sequential: true });
    expect(prepared.todoist).toBeNull();
    await repo.importRows(prepared.rows);
    const projects = (await db.projects.toArray()).filter((p) => !p.deletedAt);
    // Sorted by title: ids made in the same millisecond don't sort in the file's order.
    expect(projects.map((p) => [p.title, p.areaId]).sort()).toEqual([
      ['Claude test list', null],
      ['Claude test on hold', null],
      ['Claude test project', null],
    ]);
    expect((await db.tags.toArray()).map((t) => t.title).sort()).toEqual(['Child tag', 'Claude test tag', 'Flagged', 'Sequential']);
    expect((await db.headings.toArray()).map((h) => h.title)).toEqual(['Has subtasks']);
    const weekly = (await db.todos.toArray()).find((t) => t.title === 'Repeats weekly' && !t.repeatOf)!;
    expect(weekly.repeat?.mode).toBe('afterCompletion');
    await undo();
    expect((await db.todos.toArray()).filter((t) => !t.deletedAt)).toHaveLength(0);
  });

  it('takes an OmniFocus export only on its own, and refuses one with nothing open', async () => {
    await expect(prepareImport([{ name: FILE, text: EXPORT }, { name: 'Work.csv', text: TODOIST_EXPORT }])).rejects.toThrow('An OmniFocus export is imported on its own');
    await expect(prepareImport([{ name: FILE, text: '- Done @parallel(true) @autodone(false) @done(2026-12-01 09:00)\n' }])).rejects.toThrow('no open projects');
  });
});
