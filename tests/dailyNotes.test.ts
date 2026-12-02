/**
 * Daily notes (FR-24.1): the notes file's checks and day-by-day merge, and
 * syncing it beside the tasks through a faked GitHub (tests/fakeGitHub.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { db, SCHEMA_VERSION } from '../src/lib/db/database';
import * as repo from '../src/lib/db/repo';
import { clearUndo } from '../src/lib/db/history';
import { deriveKey, parseEnvelope, unseal } from '../src/lib/sync/crypto';
import { syncOnce } from '../src/lib/sync/cycle';
import { clearConfig, type DeviceConfig } from '../src/lib/sync/device';
import { createList, joinList } from '../src/lib/sync/setup';
import { FIRST_DB, setActiveDbName } from '../src/lib/gists/active';
import { roomFix, roomWarning } from '../src/lib/model/limits';
import { asBullets, cleanNote, lostNotes, mergeNotes, readNotesFile, type DayNote } from '../src/lib/notes/model';
import { archiveNotes, notesDb, readNotes, saveNote } from '../src/lib/notes/store';
import { notesArchiveFileName, notesMarkdown, selectNotes } from '../src/lib/notes/archive';
import { buildBackup, readBackup } from '../src/lib/backup';
import { sync } from '../src/lib/sync/sync.svelte';
import { archiveCutoff } from '../src/lib/archive';
import { notesProblem, rewriteNotes } from '../src/lib/notes/sync';
import { FakeGitHub } from './fakeGitHub';
import { completedGroups, completedOn, logbookGroups, scheduledDays, scheduledOn } from '../src/lib/model/lists';
import { project, snapshotOf, todo } from './helpers';
import type { Area } from '../src/lib/model/types';

const at = (hhmm: string) => `2026-11-27T${hhmm}:00.000Z`;
const note = (date: string, text: string, time: string): DayNote => ({ date, text, modifiedAt: at(time) });
const tomb = (date: string, time: string): DayNote => ({ date, text: '', modifiedAt: at(time), deletedAt: at(time) });

describe('the notes file (FR-24.1)', () => {
  it('accepts notes and tombstones, each day once', () => {
    const notes = [note('2026-11-26', '- Called Sam', '08:00'), tomb('2026-11-25', '09:00')];
    expect(readNotesFile({ format: 1, notes })).toEqual(notes);
    expect(readNotesFile({ format: 1, notes: [] })).toEqual([]);
  });

  it('refuses a file with anything wrong in it', () => {
    const ok = note('2026-11-26', '- x', '08:00');
    expect(readNotesFile({ format: 2, notes: [ok] })).toBeNull();
    expect(readNotesFile({ format: 1 })).toBeNull();
    expect(readNotesFile({ format: 1, notes: [ok, ok] })).toBeNull();
    expect(readNotesFile({ format: 1, notes: [{ ...ok, date: '2026-13-01' }] })).toBeNull();
    expect(readNotesFile({ format: 1, notes: [{ ...ok, modifiedAt: 'yesterday' }] })).toBeNull();
    expect(readNotesFile({ format: 1, notes: [{ ...ok, extra: 1 }] })).toBeNull();
    expect(readNotesFile({ format: 1, notes: [{ ...tomb('2026-11-26', '08:00'), text: 'left' }] })).toBeNull();
  });

  it('cleans blank bullets and shows every line as a bullet', () => {
    expect(cleanNote('- Called Sam\n- \n\n-   \nBought milk  ')).toBe('- Called Sam\nBought milk');
    expect(cleanNote('- \n')).toBe('');
    expect(asBullets('- Called Sam\nBought **milk**\n1. first')).toBe('- Called Sam\n- Bought **milk**\n1. first');
  });
});

describe('day views (FR-24.3) and the calendar marks (FR-24.2)', () => {
  const ref = '2026-11-27';

  it("lists a past day's completed and canceled tasks, newest first, waiting or moved, not trashed", () => {
    const early = todo({ title: 'Early', status: 'completed', completedAt: '2026-11-24T15:00:00.000Z', loggedAt: '2026-11-25T08:00:00.000Z' });
    const late = todo({ title: 'Late', status: 'canceled', completedAt: '2026-11-24T20:00:00.000Z' });
    const trashed = todo({ title: 'Trashed', status: 'completed', completedAt: '2026-11-24T16:00:00.000Z', trashedAt: '2026-11-25T08:00:00.000Z' });
    const other = todo({ title: 'Other day', status: 'completed', completedAt: '2026-11-22T16:00:00.000Z' });
    const open = todo({ title: 'Open' });
    const s = snapshotOf({ todos: [early, late, trashed, other, open] });
    expect(completedOn(s, '2026-11-24').map((t) => t.title)).toEqual(['Late', 'Early']);
  });

  it('groups a past day by project in sidebar order, not by name, each by priority then newest; Completed keeps its days in that order (FR-24.3)', () => {
    const area: Area = { id: 'area-home', createdAt: '', modifiedAt: '', deletedAt: null, sortKey: 'a0', title: 'Home', tagIds: [], collapsed: false };
    // Zebra comes before Apple in the sidebar.
    const zebra = project({ title: 'Zebra', areaId: area.id, sortKey: 'a0' });
    const apple = project({ title: 'Apple', areaId: area.id, sortKey: 'a1' });
    const loose = project({ title: 'Loose', sortKey: 'a0' });
    const done = (title: string, at: string, over: Partial<Parameters<typeof todo>[0]> = {}) =>
      todo({ title, status: 'completed', completedAt: `2026-11-24T${at}:00.000Z`, loggedAt: '2026-11-25T08:00:00.000Z', ...over });
    const todos = [
      done('N1', '15:00'),
      done('N2', '16:00'),
      done('L', '15:00', { projectId: loose.id }),
      done('A-none', '20:00', { projectId: apple.id }),
      done('A-p2', '15:00', { projectId: apple.id, priority: 2 }),
      done('A-p1', '14:00', { projectId: apple.id, priority: 1 }),
      done('Z', '15:00', { projectId: zebra.id }),
      done('H', '15:00', { areaId: area.id }),
      todo({ title: 'Older', status: 'completed', completedAt: '2026-11-22T15:00:00.000Z', loggedAt: '2026-11-25T08:00:00.000Z', projectId: zebra.id }),
    ];
    const s = snapshotOf({ todos, projects: [apple, zebra, loose], areas: [area] });
    const groups = completedGroups(s, '2026-11-24');
    expect(groups.map((g) => [g.title, g.todos.map((t) => t.title)])).toEqual([
      ['Home', ['H']],
      ['Zebra', ['Z']],
      ['Apple', ['A-p1', 'A-p2', 'A-none']],
      ['Loose', ['L']],
      ['No project', ['N2', 'N1']],
    ]);
    expect(groups[1].subtitle).toBe('Home');
    // Completed: the same order within each day, no project groups, newest day first.
    const days = logbookGroups(s, '2026-11-28');
    expect(days.map((g) => g.todos.map((t) => t.title))).toEqual([['H', 'Z', 'A-p1', 'A-p2', 'A-none', 'L', 'N2', 'N1'], ['Older']]);
  });

  it("lists a later day's tasks in Scheduled's order, and marks the days that have them", () => {
    const p2 = todo({ title: 'P2', start: 'unscheduled', startDate: '2026-11-30', priority: 2, sortKey: 'a0' });
    const p1 = todo({ title: 'P1', start: 'unscheduled', startDate: '2026-11-30', priority: 1, sortKey: 'a1' });
    const none = todo({ title: 'None', start: 'unscheduled', startDate: '2026-11-30', sortKey: 'a2' });
    const later = todo({ title: 'Later', start: 'unscheduled', startDate: '2026-12-02' });
    const today = todo({ title: 'Today', start: 'unscheduled', startDate: ref });
    const s = snapshotOf({ todos: [p2, p1, none, later, today] });
    expect(scheduledOn(s, ref, '2026-11-30').map((t) => t.title)).toEqual(['P1', 'P2', 'None']);
    expect([...scheduledDays(s, ref)].sort()).toEqual(['2026-11-30', '2026-12-02']);
  });
});

describe('merging notes day by day', () => {
  it('keeps the later change, and pushes only what the gist lacks', () => {
    const r = mergeNotes([note('2026-11-26', 'mine', '09:00')], [note('2026-11-26', 'theirs', '10:00')], at('11:00'));
    expect(r.merged).toEqual([note('2026-11-26', 'theirs', '10:00')]);
    expect(r.toApply).toEqual([note('2026-11-26', 'theirs', '10:00')]);
    expect(r.pushNeeded).toBe(false);

    const back = mergeNotes([note('2026-11-26', 'mine', '10:30')], [note('2026-11-26', 'theirs', '10:00')], at('11:00'));
    expect(back.merged).toEqual([note('2026-11-26', 'mine', '10:30')]);
    expect(back.toApply).toEqual([]);
    expect(back.pushNeeded).toBe(true);
  });

  it('adds days each side lacks', () => {
    const r = mergeNotes([note('2026-11-25', 'a', '09:00')], [note('2026-11-26', 'b', '09:00')], at('11:00'));
    expect(r.merged.map((n) => n.date)).toEqual(['2026-11-25', '2026-11-26']);
    expect(r.toApply.map((n) => n.date)).toEqual(['2026-11-26']);
    expect(r.pushNeeded).toBe(true);
  });

  it('counts a time later than now as now', () => {
    const future = note('2026-11-26', 'clock ahead', '23:00');
    const r = mergeNotes([future], [note('2026-11-26', 'theirs', '10:30')], at('11:00'));
    // Both count as 11:00 or earlier: the gist's 10:30 loses to this device's "now".
    expect(r.merged[0].text).toBe('clock ahead');
  });

  it('drops tombstones past 30 days on both sides, and keeps newer ones', () => {
    const cleared = (date: string): DayNote => ({ date, text: '', modifiedAt: `${date}T08:00:00.000Z`, deletedAt: `${date}T08:00:00.000Z` });
    const old = cleared('2026-10-26'); // 32 days before 2026-11-27
    const recent = cleared('2026-10-30'); // 28 days before
    const r = mergeNotes([old, recent], [old], at('11:00'));
    expect(r.merged.map((n) => n.date)).toEqual(['2026-10-30']);
    expect(r.toDrop).toEqual(['2026-10-26']);
    expect(r.pushNeeded).toBe(true);
  });

  it('finds this device’s notes another device’s later change replaced', () => {
    const mine = [note('2026-11-26', 'mine', '09:00'), note('2026-11-25', 'kept', '09:00')];
    const merged = [note('2026-11-26', 'theirs', '10:00'), note('2026-11-25', 'kept', '09:00')];
    expect(lostNotes(mine, merged, at('08:00'))).toEqual(['2026-11-26']);
    // A change from before the last sync read this device was already in the gist.
    expect(lostNotes(mine, merged, at('09:30'))).toEqual([]);
  });
});

let gh: FakeGitHub;
const ACK = { at: '2026-11-12T20:00:00.000Z', limitationsUpdated: '2026-11-12' };

/** Start over as a new device: no tasks, no notes, not connected. */
async function newDevice(): Promise<void> {
  await db.delete();
  await db.open();
  await notesDb.delete();
  await notesDb.open();
  await clearConfig();
}

/** The gist's notes, decrypted with `config`'s key. */
async function gistNotes(config: DeviceConfig): Promise<DayNote[]> {
  const file = gh.file(config.gistId, 'notes.json');
  if (!file) throw new Error('no notes.json');
  const env = parseEnvelope(file, 'mytasks-notes')!;
  return (JSON.parse(await unseal(config.key, env)) as { notes: DayNote[] }).notes;
}

/** Sync and keep the mark, as the engine does. */
async function synced(config: DeviceConfig): Promise<DeviceConfig> {
  return { ...config, lastSync: await syncOnce(config), lastSyncedAt: new Date().toISOString() };
}

beforeEach(async () => {
  setActiveDbName(FIRST_DB);
  await newDevice();
  clearUndo();
  gh = new FakeGitHub();
  vi.stubGlobal('fetch', gh.fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('syncing daily notes (FR-24.1)', () => {
  it('writes nothing for notes until there is one', async () => {
    let config = await createList('good', 'correct horse', ACK);
    await repo.createTodo({ title: 'a task' });
    config = await synced(config);
    expect(gh.file(config.gistId, 'notes.json')).toBeUndefined();
    expect(config.lastSync?.notes).toBeUndefined();
  });

  it('takes a note to another device, encrypted, leaving the tasks file alone', async () => {
    let a = await createList('good', 'correct horse', ACK);
    await saveNote('2026-11-27', '- Recorded the intro\n- ');
    a = await synced(a);
    const tasksFile = gh.file(a.gistId)!;
    await expect(gistNotes(a)).resolves.toEqual([expect.objectContaining({ date: '2026-11-27', text: '- Recorded the intro' })]);
    expect(gh.file(a.gistId, 'notes.json')).not.toContain('Recorded');
    expect(JSON.parse(await unseal(a.key, parseEnvelope(tasksFile)!)).schema).toBe(SCHEMA_VERSION);

    await newDevice();
    const b = await joinList('good', a.gistId, 'correct horse', ACK);
    await syncOnce(b);
    expect((await readNotes()).map((n) => n.text)).toEqual(['- Recorded the intro']);
  });

  it('doesn’t write an unchanged notes file again', async () => {
    let config = await createList('good', 'correct horse', ACK);
    await saveNote('2026-11-27', '- one');
    config = await synced(config);
    const writes = gh.writes;
    config = await synced(config);
    expect(gh.writes).toBe(writes);
    await saveNote('2026-11-27', '- one\n- two');
    config = await synced(config);
    expect(gh.writes).toBe(writes + 1);
    expect((await gistNotes(config))[0].text).toBe('- one\n- two');
  });

  it('clears a note on every device', async () => {
    let a = await createList('good', 'correct horse', ACK);
    await saveNote('2026-11-27', '- to clear');
    a = await synced(a);
    await saveNote('2026-11-27', '- ');
    a = await synced(a);
    expect(await gistNotes(a)).toEqual([expect.objectContaining({ date: '2026-11-27', text: '', deletedAt: expect.any(String) })]);
    await newDevice();
    const b = await joinList('good', a.gistId, 'correct horse', ACK);
    await syncOnce(b);
    expect((await readNotes()).filter((n) => !n.deletedAt)).toEqual([]);
  });

  it('never writes over a notes file it can’t read, and still syncs the tasks', async () => {
    let config = await createList('good', 'correct horse', ACK);
    await saveNote('2026-11-27', '- mine');
    config = await synced(config);
    gh.gists.get(config.gistId)!.files['notes.json'].content = '{"app":"mytasks-notes"}';
    await saveNote('2026-11-27', '- changed');
    await repo.createTodo({ title: 'still syncs' });
    config = await synced(config);
    expect(get(notesProblem)).toBe('unreadable');
    expect(gh.file(config.gistId, 'notes.json')).toBe('{"app":"mytasks-notes"}');
    expect(gh.file(config.gistId)).toBeDefined();
  });

  it('tells the device whose note another device replaced', async () => {
    let a = await createList('good', 'correct horse', ACK);
    await saveNote('2026-11-27', '- start');
    a = await synced(a);
    const aNotes = await readNotes();
    // Another device changes the same day's note later, and syncs first.
    await newDevice();
    let b = await joinList('good', a.gistId, 'correct horse', ACK);
    b = await synced(b);
    await new Promise((r) => setTimeout(r, 10));
    await saveNote('2026-11-27', '- from B');
    const bTime = Date.parse((await readNotes())[0].modifiedAt);
    await synced(b);
    // Back to the first device, which changed it too after its last sync, but before B did.
    await notesDb.notes.clear();
    await notesDb.notes.bulkPut(aNotes.map((n) => ({ ...n, text: '- from A', modifiedAt: new Date(bTime - 2).toISOString() })));
    const lost: string[] = [];
    await syncOnce({ ...a, lastSync: { ...a.lastSync!, readAt: aNotes[0].modifiedAt } }, async () => {}, (l) => lost.push(...l.map((c) => `${c.kind}:${c.id}:${c.title}`)));
    expect(lost).toEqual(['note:2026-11-27:Daily note, Fri, Nov 27']);
    expect((await readNotes())[0].text).toBe('- from B');
  });

  it('rewrites the notes with a new passphrase', async () => {
    let config = await createList('good', 'correct horse', ACK);
    await saveNote('2026-11-27', '- secret');
    config = await synced(config);
    const salt = 'AAAAAAAAAAAAAAAAAAAAAA==';
    const next = { ...config, salt, key: await deriveKey('new passphrase!', salt) };
    await rewriteNotes(next);
    expect((await gistNotes(next))[0].text).toBe('- secret');
  });
});

describe('the room warning with daily notes', () => {
  it('warns of a notes file near 5 MB, alone or with the tasks', () => {
    const mb = (n: number) => Math.round(n * 1024 * 1024);
    expect(roomWarning(10, mb(1), mb(1))).toBeNull();
    expect(roomWarning(10, mb(1), mb(4.6))).toBe('Your daily notes are 4.6 MB of 5 MB.');
    expect(roomWarning(10, mb(4.6), mb(4.7))).toBe('Your gist is 4.6 MB of 5 MB · daily notes 4.7 MB of 5 MB.');
    expect(roomWarning(10, mb(4.6), null)).toBe('Your gist is 4.6 MB of 5 MB.');
  });

  it('leads to Settings › Daily Notes only when the notes alone are near (FR-24.6)', () => {
    const mb = (n: number) => Math.round(n * 1024 * 1024);
    expect(roomFix(10, mb(1), mb(4.6))).toBe('notes');
    expect(roomFix(10, mb(4.6), mb(4.7))).toBe('guide');
    expect(roomFix(4600, mb(1), mb(4.7))).toBe('guide');
    expect(roomFix(10, mb(1), null)).toBe('guide');
  });
});

describe('restoring daily notes from a backup (FR-12.8, FR-24.6)', () => {
  it('replaces the notes on the device and in the gist; a note written since is cleared everywhere', async () => {
    let a = await createList('good', 'correct horse', ACK);
    sync.connected(a);
    await saveNote('2026-11-26', '- kept');
    await saveNote('2026-11-27', '- changed later');
    a = await synced(a);
    const backup = readBackup(await buildBackup());
    await saveNote('2026-11-27', '- changed after the backup');
    await saveNote('2026-11-28', '- written after the backup');
    a = await synced(a);
    expect(await sync.restore(backup.list, backup.notes)).toBe('synced');
    const live = (ns: DayNote[]) => ns.filter((n) => !n.deletedAt).map((n) => `${n.date} ${n.text}`);
    expect(live(await readNotes())).toEqual(['2026-11-26 - kept', '2026-11-27 - changed later']);
    expect(live(await gistNotes(a))).toEqual(['2026-11-26 - kept', '2026-11-27 - changed later']);
    // Another device that had the note written since loses it at its next sync.
    await newDevice();
    const b = await joinList('good', a.gistId, 'correct horse', ACK);
    await syncOnce(b);
    expect(live(await readNotes())).toEqual(['2026-11-26 - kept', '2026-11-27 - changed later']);
  });

  it('leaves the notes as they are for a version 1 backup', async () => {
    let a = await createList('good', 'correct horse', ACK);
    sync.connected(a);
    const backup = readBackup(await buildBackup());
    await saveNote('2026-11-27', '- written after');
    a = await synced(a);
    const before = gh.file(a.gistId, 'notes.json');
    await sync.restore(backup.list, null);
    expect((await readNotes()).map((n) => n.text)).toEqual(['- written after']);
    expect(gh.file(a.gistId, 'notes.json')).toBe(before);
  });

  it('never writes over a notes file it can’t read, though this device’s notes are replaced', async () => {
    let a = await createList('good', 'correct horse', ACK);
    sync.connected(a);
    await saveNote('2026-11-26', '- in the backup');
    a = await synced(a);
    const backup = readBackup(await buildBackup());
    gh.gists.get(a.gistId)!.files['notes.json'].content = '{"app":"mytasks-notes"}';
    await saveNote('2026-11-27', '- written after');
    expect(await sync.restore(backup.list, backup.notes)).toBe('synced');
    expect(gh.file(a.gistId, 'notes.json')).toBe('{"app":"mytasks-notes"}');
    expect((await readNotes()).filter((n) => !n.deletedAt).map((n) => n.text)).toEqual(['- in the backup']);
  });

  it('changes nothing when the notes would be too large to upload', async () => {
    const a = await createList('good', 'correct horse', ACK);
    sync.connected(a);
    await repo.createTodo({ title: 'one' });
    const backup = readBackup(await buildBackup());
    const big = Array.from({ length: 45 }, (_, i) => ({ date: `2025-${String((i % 12) + 1).padStart(2, '0')}-${String(Math.floor(i / 12) + 1).padStart(2, '0')}`, text: 'x'.repeat(90_000), modifiedAt: at('08:00') }));
    await saveNote('2026-11-27', '- mine');
    await expect(sync.restore(backup.list, big)).rejects.toMatchObject({ code: 'toolarge' });
    expect((await readNotes()).map((n) => n.text)).toEqual(['- mine']);
  });
});

describe('archiving daily notes (FR-24.6)', () => {
  it('picks the notes for days before the cutoff, never a later day’s, oldest first', () => {
    const notes = [note('2025-11-27', '- b', '08:00'), note('2024-03-01', '- a', '08:00'), tomb('2024-01-01', '08:00'), note('2026-12-25', '- ahead', '08:00')];
    const before = archiveCutoff('2026-11-28', 365);
    expect(before).toBe('2025-11-28');
    expect(selectNotes(notes, before).map((n) => n.date)).toEqual(['2024-03-01', '2025-11-27']);
    // However many days are given, a note written ahead stays until its day is past.
    expect(selectNotes(notes, archiveCutoff('2026-11-28', 1)).map((n) => n.date)).toEqual(['2024-03-01', '2025-11-27']);
  });

  it('writes Markdown, a heading per day with its bullets, and names the file by the gist', () => {
    const md = notesMarkdown([note('2025-11-24', '- Called Sam\nBought **milk**', '08:00'), note('2025-11-25', '- One', '08:00')]);
    expect(md).toBe('# My Tasks daily notes\n\n## Monday, November 24, 2025\n\n- Called Sam\n- Bought **milk**\n\n## Tuesday, November 25, 2025\n\n- One\n');
    expect(notesArchiveFileName('2026-11-28', { name: 'Work', colour: 'blue' })).toBe('My Tasks Work notes archive 2026-11-28.md');
  });

  it('clears what was archived on every device, keeping a note changed since it was picked', async () => {
    let a = await createList('good', 'correct horse', ACK);
    await saveNote('2024-03-01', '- old');
    await saveNote('2024-03-02', '- old, then changed');
    await saveNote('2026-11-27', '- recent');
    a = await synced(a);
    const picked = selectNotes(await readNotes(), '2025-01-01');
    expect(picked).toHaveLength(2);
    await new Promise((r) => setTimeout(r, 5));
    await saveNote('2024-03-02', '- changed while the file was saved');
    expect(await archiveNotes(picked)).toBe(1);
    a = await synced(a);
    const live = (ns: DayNote[]) => ns.filter((n) => !n.deletedAt).map((n) => n.date);
    expect(live(await gistNotes(a))).toEqual(['2024-03-02', '2026-11-27']);
    await newDevice();
    const b = await joinList('good', a.gistId, 'correct horse', ACK);
    await syncOnce(b);
    expect(live(await readNotes())).toEqual(['2024-03-02', '2026-11-27']);
  });
});
