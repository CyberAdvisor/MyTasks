/**
 * Tests for Milestone 5e: GitHub Gist as the data store, with encryption
 * (FR-19). GitHub is faked in memory (tests/fakeGitHub.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../src/lib/db/database';
import * as repo from '../src/lib/db/repo';
import { clearUndo, onLocalChange, undo } from '../src/lib/db/history';
import { DecryptError, base64Bytes, deriveKey, newSalt, parseEnvelope, seal, toBase64, unseal } from '../src/lib/sync/crypto';
import { SyncError, sealPayload, syncOnce } from '../src/lib/sync/cycle';
import { clearConfig, listGists, loadConfig, saveConfig, type DeviceConfig } from '../src/lib/sync/device';
import { GistError, checkToken, nameFromDescription, readGist, writeGist } from '../src/lib/sync/github';
import { readSettings } from '../src/lib/model/settings';
import { adoptRemote, applyRemote, readLocal } from '../src/lib/sync/local';
import { changesSince, returnCheck } from '../src/lib/state/live';
import { SYNCED_SETTINGS, SYNCED_TABLES, mergePayloads, type Payload } from '../src/lib/sync/payload';
import { VALIDATED_SETTINGS } from '../src/lib/sync/validate';
import { addExistingGist, addNewGist, addableGists, createList, joinGist, joinList, lookUp, unlockGist } from '../src/lib/sync/setup';
import { UPDATE_STEP, clock, errorText, problemText, syncMessage, syncedLine } from '../src/lib/sync/messages';
import { backupProblemText } from '../src/lib/backup';
import { CHANGE_FILE, deviceKind, readChange } from '../src/lib/sync/passphraseChange';
import { notesDb, readNotes, saveNote } from '../src/lib/notes/store';
import { notesProblem } from '../src/lib/notes/sync';
import { get } from 'svelte/store';
import { problems } from '../src/lib/state/problems.svelte';
import { OFFLINE_RETRY_MS, SyncEngine, sync } from '../src/lib/sync/sync.svelte';
import { FakeGitHub } from './fakeGitHub';
import { FIRST_DB, dbNameFor, setActiveDbName } from '../src/lib/gists/active';
import { project, todo } from './helpers';
import { PROJECT_PARTS, RECORD_FIELDS, TODO_PARTS, stampParts, toSeconds } from '../src/lib/model/parts';
import { replacement } from '../src/lib/sync/payload';
import { LOST_SHOWN, lostChanges, lostTitle, lostWhat } from '../src/lib/sync/lost';


describe('merging part by part (FR-19.10)', () => {
  const at = (hhmm: string) => `2026-11-23T${hhmm}:00.000Z`;
  const secs = (hhmm: string) => toSeconds(at(hhmm));
  const base = todo({ id: 'm', title: 'Buy milk', modifiedAt: at('08:00'), ft: {} });

  it('keeps one device’s completion and the other’s note', () => {
    const john = { ...base, status: 'completed' as const, completedAt: at('09:00'), modifiedAt: at('09:00'), ft: { s: secs('09:00') } };
    const jane = { ...base, notes: '2 litres', modifiedAt: at('10:00'), ft: { n: secs('10:00') } };
    // John's phone syncs after Jane's: the gist holds her later copy.
    const r = mergePayloads(payload({ todos: [john] }), payload({ todos: [jane] }), at('11:00'));
    const merged = r.merged.tables.todos[0] as typeof base;
    expect(merged).toMatchObject({ status: 'completed', completedAt: at('09:00'), notes: '2 litres', modifiedAt: at('10:00') });
    expect(merged.ft).toEqual({ s: secs('09:00'), n: secs('10:00') });
    expect(r.toApply.tables.todos).toEqual([merged]);
    expect(r.pushNeeded).toBe(true);
    // Jane's device then takes the combined copy and has nothing to push back.
    const back = mergePayloads(payload({ todos: [jane] }), r.merged, at('11:01'));
    expect(back.toApply.tables.todos).toEqual([merged]);
    expect(back.pushNeeded).toBe(false);
  });

  it('keeps the later change when both changed the same part', () => {
    const john = { ...base, title: 'Milk', modifiedAt: at('09:00'), ft: { t: secs('09:00') } };
    const jane = { ...base, title: 'Oat milk', modifiedAt: at('10:00'), ft: { t: secs('10:00') } };
    const r = mergePayloads(payload({ todos: [john] }), payload({ todos: [jane] }), at('11:00'));
    expect(r.merged.tables.todos[0]).toBe(jane);
    expect(r.pushNeeded).toBe(false);
  });

  it('keeps a note when another device set a priority by itself later', () => {
    const mine = { ...base, notes: 'Call first', modifiedAt: at('08:59'), ft: { n: secs('08:59') } };
    const auto = { ...base, priority: 2 as const, prioritySource: 'auto' as const, modifiedAt: at('09:00'), ft: { p: secs('09:00') } };
    const merged = mergePayloads(payload({ todos: [mine] }), payload({ todos: [auto] }), at('10:00')).merged.tables.todos[0];
    expect(merged).toMatchObject({ notes: 'Call first', priority: 2, prioritySource: 'auto' });
  });

  it('merges a project part by part too, and a deletion as a whole', () => {
    const p = project({ id: 'p', modifiedAt: at('08:00'), ft: {} });
    const renamed = { ...p, title: 'Move house', modifiedAt: at('09:00'), ft: { t: secs('09:00') } };
    const tagged = { ...p, tagIds: ['x'], modifiedAt: at('10:00'), ft: { g: secs('10:00') } };
    expect(mergePayloads(payload({ projects: [renamed] }), payload({ projects: [tagged] }), at('11:00')).merged.tables.projects[0]).toMatchObject({
      title: 'Move house',
      tagIds: ['x'],
    });
    const edited = { ...base, notes: 'later note', modifiedAt: at('09:00'), ft: { n: secs('09:00') } };
    const gone = { id: 'm', deletedAt: at('10:00'), modifiedAt: at('10:00') };
    expect(mergePayloads(payload({ todos: [edited] }), payload({ todos: [gone as never] }), at('11:00')).merged.tables.todos[0]).toEqual(gone);
    // A deletion wins over a later change too, on either side (FR-12.3), and a deletion kept here is pushed.
    const after = { ...base, notes: 'after', modifiedAt: at('10:30'), ft: { n: secs('10:30') } };
    const remoteGone = mergePayloads(payload({ todos: [after] }), payload({ todos: [gone as never] }), at('11:00'));
    expect(remoteGone.merged.tables.todos[0]).toEqual(gone);
    expect(remoteGone.toApply.tables.todos).toEqual([gone]);
    const localGone = mergePayloads(payload({ todos: [gone as never] }), payload({ todos: [after] }), at('11:00'));
    expect(localGone.merged.tables.todos[0]).toEqual(gone);
    expect(localGone.toApply.tables.todos).toBeUndefined();
    expect(localGone.pushNeeded).toBe(true);
    // A record a restore brought back wins over a deletion from before the restore, not one after it (FR-12.8).
    const restore = [{ key: 'restoredAt', value: at('10:30'), modifiedAt: at('10:30') }];
    const restored = { ...base, notes: 'restored', modifiedAt: at('10:30'), ft: { n: secs('10:30') } };
    const before = mergePayloads(payload({ todos: [gone as never] }), payload({ todos: [restored] }, restore), at('11:00'));
    expect(before.merged.tables.todos[0]).toEqual(restored);
    const goneAfter = { id: 'm', deletedAt: at('10:45'), modifiedAt: at('10:45') };
    expect(mergePayloads(payload({ todos: [goneAfter as never] }, restore), payload({ todos: [restored] }, restore), at('11:00')).merged.tables.todos[0]).toEqual(goneAfter);
  });

  it('goes by the whole record for copies with no part times, as from before part times', () => {
    const older = { ...base, title: 'A', notes: 'a', modifiedAt: at('09:00') };
    const newer = { ...base, title: 'B', modifiedAt: at('10:00') };
    expect(mergePayloads(payload({ todos: [older] }), payload({ todos: [newer] }), at('11:00')).merged.tables.todos[0]).toBe(newer);
  });

  it('puts every field of a task and a project in exactly one part', () => {
    const covered = (parts: Record<string, readonly string[]>, record: object) => {
      const listed = [...Object.values(parts).flat(), ...RECORD_FIELDS];
      expect(new Set(listed).size).toBe(listed.length);
      expect([...listed].sort()).toEqual([...new Set([...Object.keys(record), 'ft'])].sort());
    };
    covered(TODO_PARTS, todo());
    covered(PROJECT_PARTS, project());
  });

  it('drops part times older than 180 days when the record next changes', () => {
    const now = at('12:00');
    const old = toSeconds(now) - 181 * 86_400;
    const recent = toSeconds(now) - 10 * 86_400;
    expect(stampParts({ t: old, n: recent }, ['s'], now)).toEqual({ n: recent, s: toSeconds(now) });
  });

  it('stamps only the parts a change touched, undo included, and never a change from the gist', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(at('09:00')));
      const id = await repo.createTodo({ title: 'Plan' });
      expect((await db.todos.get(id))?.ft).toEqual({});
      vi.setSystemTime(new Date(at('09:10')));
      await repo.updateTodoText(id, { notes: 'with Sam' });
      expect((await db.todos.get(id))?.ft).toEqual({ n: secs('09:10') });
      vi.setSystemTime(new Date(at('09:20')));
      await repo.setTodoStatus(id, 'completed');
      expect((await db.todos.get(id))?.ft).toMatchObject({ n: secs('09:10'), s: secs('09:20') });
      // Undo puts the old record back, its old times included; the parts it changes are stamped now.
      vi.setSystemTime(new Date(at('09:30')));
      await undo();
      const undone = (await db.todos.get(id))!;
      expect(undone.status).toBe('open');
      expect(undone.ft).toMatchObject({ n: secs('09:10'), s: secs('09:30') });
      // A change from the gist keeps the gist's own times.
      const theirs = { ...undone, title: 'Plan trip', modifiedAt: at('09:40'), ft: { ...undone.ft, t: secs('09:35') } };
      vi.setSystemTime(new Date(at('09:45')));
      await applyRemote({ tables: { todos: [theirs] }, settings: [] });
      expect((await db.todos.get(id))?.ft).toEqual(theirs.ft);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stamps every part of a restored task and project, so no older copy wins a part back (FR-12.8)', () => {
    const now = at('12:00');
    const list = payload({ todos: [{ ...base, ft: { n: secs('08:00') } }], projects: [project({ id: 'p', ft: {} })] });
    const next = replacement(list, {}, now);
    expect(next.tables.todos[0].ft).toEqual(Object.fromEntries(Object.keys(TODO_PARTS).map((k) => [k, toSeconds(now)])));
    expect(Object.keys(next.tables.projects[0].ft!).sort()).toEqual(Object.keys(PROJECT_PARTS).sort());
    // The restore's time is kept, so the records it brings back win over older deletions elsewhere.
    expect(next.settings.find((x) => x.key === 'restoredAt')).toEqual({ key: 'restoredAt', value: now, modifiedAt: now });
  });
});

describe('the lost-change notice (FR-19.12)', () => {
  const at = (hhmm: string) => `2026-11-23T${hhmm}:00.000Z`;
  const secs = (hhmm: string) => toSeconds(at(hhmm));
  // This device last synced at 8:30; the gist's copies are from another device.
  const since = at('08:30');
  const base = todo({ id: 'm', title: 'Buy milk', modifiedAt: at('08:00'), ft: {} });
  const lost = (mine: object[], theirs: object[], table = 'todos', extra: object = {}) => {
    const local = payload({ [table]: mine, ...extra });
    return lostChanges(local, mergePayloads(local, payload({ [table]: theirs, ...extra }), at('11:00')).merged, since);
  };

  it('names the part this device changed that a later change replaced', () => {
    const mine = { ...base, title: 'Milk', modifiedAt: at('09:00'), ft: { t: secs('09:00') } };
    const theirs = { ...base, title: 'Oat milk', modifiedAt: at('10:00'), ft: { t: secs('10:00') } };
    expect(lost([mine], [theirs])).toEqual([{ kind: 'todo', id: 'm', title: 'Oat milk', what: ['title'], deleted: false }]);
  });

  it('says nothing when different parts were changed, both kept', () => {
    const mine = { ...base, status: 'completed', completedAt: at('09:00'), modifiedAt: at('09:00'), ft: { s: secs('09:00') } };
    const theirs = { ...base, notes: 'note', modifiedAt: at('10:00'), ft: { n: secs('10:00') } };
    expect(lost([mine], [theirs])).toEqual([]);
  });

  it('says nothing when both completed it, or only an automatic priority was replaced', () => {
    const done = (hhmm: string) => ({ ...base, status: 'completed', completedAt: at(hhmm), modifiedAt: at(hhmm), ft: { s: secs(hhmm) } });
    expect(lost([done('09:00')], [done('10:00')])).toEqual([]);
    const auto = { ...base, priority: 2, prioritySource: 'auto', modifiedAt: at('09:00'), ft: { p: secs('09:00') } };
    const chosen = { ...base, priority: 1, prioritySource: 'user', modifiedAt: at('10:00'), ft: { p: secs('10:00') } };
    expect(lost([auto], [chosen])).toEqual([]);
  });

  it('says a completion was lost, and a change from before the last sync isn’t counted', () => {
    const mine = { ...base, status: 'completed', completedAt: at('09:00'), modifiedAt: at('09:00'), ft: { s: secs('09:00') } };
    const theirs = { ...base, status: 'canceled', modifiedAt: at('10:00'), ft: { s: secs('10:00') } };
    expect(lost([mine], [theirs])[0].what).toEqual(['completed']);
    const synced = { ...mine, modifiedAt: at('08:10'), ft: { s: secs('08:10') } };
    expect(lost([synced], [theirs])).toEqual([]);
  });

  it('reports a task changed here and deleted on another device', () => {
    const mine = { ...base, notes: 'x', modifiedAt: at('09:00'), ft: { n: secs('09:00') } };
    const gone = { id: 'm', deletedAt: at('10:00'), modifiedAt: at('10:00') };
    expect(lost([mine], [gone])).toEqual([{ kind: 'todo', id: 'm', title: 'Buy milk', what: [], deleted: true }]);
    // A change made here after the deletion loses too, and is reported the same way (FR-12.3).
    const later = { ...base, notes: 'y', modifiedAt: at('10:30'), ft: { n: secs('10:30') } };
    expect(lost([later], [gone])).toEqual([{ kind: 'todo', id: 'm', title: 'Buy milk', what: [], deleted: true }]);
  });

  it('reports a replaced checklist item under its task, but not one with the same content', () => {
    const item = { id: 'c', todoId: 'm', title: 'Oat', completed: false, sortKey: 'a0', createdAt: at('08:00'), deletedAt: null, ft: {} };
    const tasks = { todos: [base] };
    const mine = { ...item, completed: true, modifiedAt: at('09:00') };
    const theirs = { ...item, title: 'Soy', modifiedAt: at('10:00') };
    expect(lost([mine], [theirs], 'checklistItems', tasks)).toEqual([{ kind: 'todo', id: 'm', title: 'Buy milk', what: ['checklist'], deleted: false }]);
    // A repeat's copy made on both devices: the same content, made at different moments.
    expect(lost([{ ...item, modifiedAt: at('09:00') }], [{ ...item, modifiedAt: at('10:00') }], 'checklistItems', tasks)).toEqual([]);
  });

  it('words the notice, and lists at most LOST_SHOWN', () => {
    expect(lostTitle(1)).toBe('1 of your changes was replaced by a later change from another device');
    expect(lostTitle(3)).toBe('3 of your changes were replaced by later changes from another device');
    expect(lostWhat({ kind: 'todo', id: 'm', title: 'x', what: ['completed', 'notes'], deleted: false })).toBe('completed, notes');
    expect(lostWhat({ kind: 'todo', id: 'm', title: 'x', what: [], deleted: true })).toBe('deleted on another device');
    expect(LOST_SHOWN).toBe(10);
  });
});

let gh: FakeGitHub;

beforeEach(async () => {
  await db.delete();
  await db.open();
  // Every gist's entry goes, including ones Add Gist… added (FR-19.16).
  for (const g of await listGists()) {
    setActiveDbName(g.db);
    await clearConfig();
  }
  setActiveDbName(FIRST_DB);
  clearUndo();
  gh = new FakeGitHub();
  vi.stubGlobal('fetch', gh.fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Start over as a new device: empty list, not connected. */
async function newDevice(): Promise<void> {
  await db.delete();
  await db.open();
  await clearConfig();
}

/** Setup's risks and limitations checkbox, ticked. */
const ACK = { at: '2026-11-12T20:00:00.000Z', limitationsUpdated: '2026-11-12' };

const titles = async () => (await db.todos.toArray()).filter((t) => !t.deletedAt).map((t) => t.title).sort();

/** An empty payload with some records. */
function payload(over: Partial<Payload['tables']> = {}, settings: Payload['settings'] = []): Payload {
  const tables = {
    areas: [], projects: [], headings: [], todos: [], checklistItems: [], tags: [], contexts: [], savedSearches: [],
    ...over,
  } as Payload['tables'];
  return { app: 'mytasks', schema: 3, tables, settings };
}

describe('encryption (FR-19.6)', () => {
  it('round-trips, and a wrong passphrase is detected', async () => {
    const salt = newSalt();
    const key = await deriveKey('correct horse', salt);
    const env = await seal(key, { salt, iterations: 600_000 }, 'secret list', '2026-11-11T00:00:00Z');
    expect(JSON.stringify(env)).not.toContain('secret');
    expect(await unseal(key, env)).toBe('secret list');
    await expect(unseal(await deriveKey('wrong', salt), env)).rejects.toBeInstanceOf(DecryptError);
  });

  it('base64: encodes as btoa does, and counts bytes from the length alone, rejecting what isn’t base64 (NFR-7)', () => {
    for (let n = 0; n < 40; n++) {
      const bytes = crypto.getRandomValues(new Uint8Array(n));
      const b64 = toBase64(bytes);
      expect(b64).toBe(btoa(String.fromCharCode(...bytes)));
      expect(base64Bytes(b64)).toBe(n);
    }
    for (const bad of ['abc', 'ab=c', 'a===', 'ab$=', 'AAAA AAA']) expect(base64Bytes(bad)).toBe(-1);
  });
});

describe('merging (FR-19.4)', () => {
  it('keeps the later edit of each record, and pushes only when this device has something new', () => {
    const a = todo({ id: 'a', title: 'local newer', modifiedAt: '2026-11-11T10:00:02Z' });
    const aOld = { ...a, title: 'remote older', modifiedAt: '2026-11-11T10:00:01Z' };
    const b = todo({ id: 'b', title: 'remote newer', modifiedAt: '2026-11-11T10:00:05Z' });
    const bOld = { ...b, title: 'local older', modifiedAt: '2026-11-11T10:00:00Z' };
    const c = todo({ id: 'c', title: 'only remote', modifiedAt: '2026-11-11T09:00:00Z' });
    const r = mergePayloads(payload({ todos: [a, bOld] }), payload({ todos: [aOld, b, c] }));
    expect(r.toApply.tables.todos?.map((t) => t.id).sort()).toEqual(['b', 'c']);
    expect(r.merged.tables.todos.map((t) => (t as typeof a).title).sort()).toEqual(['local newer', 'only remote', 'remote newer']);
    expect(r.pushNeeded).toBe(true);
    const same = mergePayloads(payload({ todos: [b] }), payload({ todos: [b] }));
    expect(same.pushNeeded).toBe(false);
    expect(same.toApply.tables.todos).toBeUndefined();
  });

  it('carries deletions as tombstones, and merges settings key by key', () => {
    const t = todo({ id: 't', modifiedAt: '2026-11-11T10:00:00Z' });
    const gone = { ...t, deletedAt: '2026-11-11T11:00:00Z', modifiedAt: '2026-11-11T11:00:00Z' };
    const r = mergePayloads(
      payload({ todos: [t] }, [{ key: 'autoP1', value: false, modifiedAt: '2026-11-11T12:00:00Z' }]),
      payload({ todos: [gone] }, [{ key: 'autoP1', value: true, modifiedAt: '2026-11-11T09:00:00Z' }]),
    );
    expect(r.toApply.tables.todos?.[0].deletedAt).not.toBeNull();
    expect(r.toApply.settings).toEqual([]);
    expect(r.merged.settings[0].value).toBe(false);
    expect(r.pushNeeded).toBe(true);
  });

  it('never lets an older copy overwrite a newer edit made on this device meanwhile', async () => {
    const id = await repo.createTodo({ title: 'mine' });
    const stale = { ...(await db.todos.get(id))!, title: 'stale', modifiedAt: '2000-01-01T00:00:00Z' };
    await applyRemote({ tables: { todos: [stale] }, settings: [] });
    expect((await db.todos.get(id))?.title).toBe('mine');
  });
});

describe('clocks that ran ahead (review follow-up 3)', () => {
  const FUTURE = '2099-01-01T00:00:00.000Z';
  /** Earlier than the test machine's clock, so an edit made now is later. */
  const NOW = '2026-01-01T00:00:00.000Z';

  /** A task on this device whose last edit carries a time far in the future. */
  async function futureTask(title = 'here'): Promise<string> {
    const id = await repo.createTodo({ title });
    await db.todos.update(id, { modifiedAt: FUTURE });
    return id;
  }

  it('corrects a future time on this device, saves it here and pushes it', async () => {
    const id = await futureTask();
    const older = { ...(await db.todos.get(id))!, title: 'gist', modifiedAt: '2025-12-01T00:00:00.000Z' };
    const m = mergePayloads(await readLocal(), payload({ todos: [older] }), NOW);
    await applyRemote(m.toApply);
    expect(await db.todos.get(id)).toMatchObject({ title: 'here', modifiedAt: NOW });
    expect(m.merged.tables.todos[0]).toMatchObject({ title: 'here', modifiedAt: NOW });
    expect(m.pushNeeded).toBe(true);
    // A later edit on another device now wins.
    const edited = { ...older, title: 'edited elsewhere', modifiedAt: '2026-01-02T00:00:00.000Z' };
    const next = mergePayloads(await readLocal(), payload({ todos: [edited] }), '2026-01-03T00:00:00.000Z');
    await applyRemote(next.toApply);
    expect((await db.todos.get(id))!.title).toBe('edited elsewhere');
  });

  it('lets the gist’s corrected copy replace a future time here', async () => {
    const id = await futureTask();
    const theirs = { ...(await db.todos.get(id))!, title: 'gist', modifiedAt: '2098-01-01T00:00:00.000Z' };
    const m = mergePayloads(await readLocal(), payload({ todos: [theirs] }), NOW);
    await applyRemote(m.toApply);
    expect(await db.todos.get(id)).toMatchObject({ title: 'gist', modifiedAt: NOW });
  });

  it('never overwrites an edit made on this device during the sync', async () => {
    const id = await futureTask();
    const m = mergePayloads(await readLocal(), payload(), NOW);
    await repo.updateTodoText(id, { title: 'typed during the sync' });
    await applyRemote(m.toApply);
    expect((await db.todos.get(id))!.title).toBe('typed during the sync');
  });

  it('corrects a future time on a setting here too', async () => {
    await repo.setSetting('autoP1', false);
    await db.settings.update('autoP1', { modifiedAt: FUTURE });
    const m = mergePayloads(await readLocal(), payload(), NOW);
    await applyRemote(m.toApply);
    expect(await db.settings.get('autoP1')).toMatchObject({ value: false, modifiedAt: NOW });
    expect(m.pushNeeded).toBe(true);
  });
});

describe('local changes (FR-19.5)', () => {
  it('notify sync, except those that came from the gist', async () => {
    const seen = vi.fn();
    const stop = onLocalChange(seen);
    await repo.createTodo({ title: 'x' });
    expect(seen).toHaveBeenCalledTimes(1);
    await applyRemote({ tables: { todos: [todo({ title: 'from gist' })] }, settings: [] });
    expect(seen).toHaveBeenCalledTimes(1);
    // The sweeps run on every return to the app; with nothing to change they
    // write nothing, so they don't start a second sync (C6).
    await repo.sweepRules();
    await repo.sweepCompleted();
    expect(seen).toHaveBeenCalledTimes(1);
    await repo.setSetting('moveToCompleted', 'manually');
    expect(seen).toHaveBeenCalledTimes(2);
    stop();
  });

  it('syncs exactly the settings the checks accept', () => {
    expect([...SYNCED_SETTINGS].sort()).toEqual([...VALIDATED_SETTINGS].sort());
  });

  it('carries Sequential Projects to another device (FR-17.1)', async () => {
    const rows = [{ tagId: 'tag-1', priority: 3 as const, contextId: null }];
    await repo.setSetting('sequentialTags', rows);
    const mine = await readLocal();
    expect(mine.settings.map((s) => s.key)).toContain('sequentialTags');
    // The other device: empty, merging the gist this device wrote.
    await db.delete();
    await db.open();
    const m = mergePayloads(await readLocal(), mine, new Date().toISOString());
    await applyRemote(m.toApply);
    expect((await db.settings.get('sequentialTags'))?.value).toEqual(rows);
  });

  it('settings carry a change time', async () => {
    await repo.setSetting('autoP1', false);
    expect((await db.settings.get('autoP1'))?.modifiedAt).toBeTruthy();
    expect((await readLocal()).settings.map((s) => s.key)).toEqual(['autoP1']);
  });

  it('undoing a creation leaves a tombstone, so the deletion syncs', async () => {
    const id = await repo.createTodo({ title: 'x' });
    await undo();
    expect((await readLocal()).tables.todos.find((t) => t.id === id)?.deletedAt).toBeTruthy();
  });
});

describe('GitHub errors (FR-19.3, FR-19.8)', () => {
  it('reports a bad token, a missing scope, no network and a rate limit', async () => {
    await expect(checkToken('bad')).rejects.toMatchObject({ code: 'token' });
    gh.tokens.set('noscope', 'repo');
    await expect(checkToken('noscope')).rejects.toMatchObject({ code: 'scope' });
    gh.offline = true;
    await expect(checkToken('good')).rejects.toMatchObject({ code: 'offline' });
    gh.offline = false;
    gh.limitedUntil = Math.floor(Date.now() / 1000) + 600;
    const e = await checkToken('good').catch((x: GistError) => x);
    expect(e).toMatchObject({ code: 'ratelimit' });
    expect((e as GistError).retryAt?.getTime()).toBe(gh.limitedUntil * 1000);
  });

  it('fetches the full file when GitHub cuts it short', async () => {
    const id = gh.add({ 'mytasks.json': 'x'.repeat(50) });
    gh.truncateOver = 10;
    expect(await readGist('good', id)).toBe('x'.repeat(50));
  });
});

describe('setup (FR-19.1 to FR-19.3)', () => {
  it('first device: creates a secret gist from this device’s list, encrypted', async () => {
    await repo.createTodo({ title: 'Buy milk' });
    expect(await lookUp('good')).toEqual({ kind: 'none' });
    const config = await createList('good', 'correct horse', ACK);
    const g = gh.gists.get(config.gistId)!;
    expect(g.description).toBe('My Tasks');
    expect(g.files['mytasks.json'].content).not.toContain('Buy milk');
    expect(parseEnvelope(g.files['mytasks.json'].content)).not.toBeNull();
    expect((await loadConfig())?.gistId).toBe(config.gistId);
  });

  it('the gist’s description carries its name in plain text, updated by the next sync (FR-19.14, FR-21.8)', async () => {
    const config = await createList('good', 'correct horse', ACK);
    await sync.connected(config);
    await repo.setSetting('gistLabel', { name: 'Work', colour: 'teal' });
    await sync.syncNow();
    const g = gh.gists.get(config.gistId)!;
    expect(g.description).toBe('My Tasks · Work');
    expect(Object.keys(g.files)).toEqual(['mytasks.json']);
  });

  it('names a new gist at Setup: its description carries the name from the start, and this device has it (FR-19.2)', async () => {
    const label = { name: 'Personal', colour: 'green' } as const;
    const config = await createList('good', 'correct horse', ACK, label);
    expect(gh.gists.get(config.gistId)!.description).toBe('My Tasks · Personal');
    expect(readSettings(await db.settings.toArray()).gistLabel).toEqual(label);
    expect((await unlockGist('good', config.gistId, 'correct horse')).label).toEqual(label);
  });

  it('lists gists by the name in their description, before any passphrase (FR-19.2)', async () => {
    expect(nameFromDescription('My Tasks · Work')).toBe('Work');
    expect(nameFromDescription('My Tasks')).toBeNull();
    expect(nameFromDescription('My Tasks · ')).toBeNull();
    expect(nameFromDescription('Notes · Work')).toBeNull();
    expect(nameFromDescription(null)).toBeNull();
    const unnamed = await createList('good', 'passphrase one', ACK);
    await newDevice();
    const named = await createList('good', 'passphrase two', ACK, { name: 'Work', colour: 'teal' });
    const found = await lookUp('good');
    expect(found.kind === 'found' && found.lists.map((l) => [l.id, l.name])).toEqual([
      [named.gistId, 'Work'],
      [unnamed.gistId, null],
    ]);
  });

  it('a gist with no name, named once at Setup, gets its name at the first sync, keeping another device’s change (FR-19.2)', async () => {
    const first = await createList('good', 'correct horse', ACK);
    await newDevice();
    const opened = await unlockGist('good', first.gistId, 'correct horse');
    expect(opened.label.name).toBeNull();
    // Another device syncs a task to the gist while the name is being typed.
    await repo.createTodo({ title: 'from another device' });
    const [added] = (await readLocal()).tables.todos;
    await newDevice();
    await writeGist('good', first.gistId, await sealPayload(opened, { ...opened.list, tables: { ...opened.list.tables, todos: [added] } }));
    // Setup on a device that already has a task: join, then the name as a synced setting, then the first sync.
    await repo.createTodo({ title: 'already here' });
    const config = await joinGist('good', opened, ACK);
    await repo.setSetting('gistLabel', { name: 'Home', colour: 'green' });
    await sync.connected(config);
    await sync.syncNow();
    expect(gh.gists.get(first.gistId)!.description).toBe('My Tasks · Home');
    const after = await unlockGist('good', first.gistId, 'correct horse');
    expect(after.label).toEqual({ name: 'Home', colour: 'green' });
    expect(after.list.tables.todos.map((r) => r.id)).toContain(added.id);
    expect(await titles()).toEqual(['already here', 'from another device']);
  });

  it('keeps the risks and limitations acknowledgment on this device, through syncs, and never in the gist', async () => {
    const config = await createList('good', 'correct horse', ACK);
    expect((await loadConfig())?.acknowledged).toEqual(ACK);
    await sync.connected(config);
    await repo.createTodo({ title: 'after setup' });
    await sync.syncNow();
    expect((await loadConfig())?.acknowledged).toEqual(ACK);
    expect(gh.gists.get(config.gistId)!.files['mytasks.json'].content).not.toContain('limitationsUpdated');
  });

  it('second device: a wrong passphrase changes nothing; the right one loads and merges the list', async () => {
    await repo.createTodo({ title: 'from first device' });
    await createList('good', 'correct horse', ACK);
    await newDevice();
    await repo.createTodo({ title: 'already here' });

    const found = await lookUp('good');
    expect(found.kind).toBe('found');
    const id = found.kind === 'found' ? found.lists[0].id : '';
    await expect(joinList('good', id, 'wrong', ACK)).rejects.toMatchObject({ code: 'wrong-passphrase' });
    expect(await loadConfig()).toBeNull();

    const config = await joinList('good', id, 'correct horse', ACK);
    expect(await titles()).toEqual(['already here', 'from first device']);
    // This device's to-do was pushed: a third device sees both.
    await newDevice();
    await joinList('good', config.gistId, 'correct horse', ACK);
    expect(await titles()).toEqual(['already here', 'from first device']);
  });

  it('lists several gists newest first, and reports gists that hold only invalid files', async () => {
    gh.add({ 'mytasks.json': 'garbage' });
    expect(await lookUp('good')).toEqual({ kind: 'invalid' });
    const a = await createList('good', 'passphrase one', ACK);
    const b = await createList('good', 'passphrase two', ACK);
    const found = await lookUp('good');
    expect(found.kind === 'found' && found.lists.map((l) => l.id)).toEqual([b.gistId, a.gistId]);
  });

  it('Add Gist… (FR-19.16): a new gist holds only its name; the open gist is untouched and stays open', async () => {
    await repo.createTodo({ title: 'in the first gist' });
    const first = await createList('good', 'correct horse', ACK);
    expect(await addableGists('good', [first.gistId])).toEqual([]);
    const db2 = await addNewGist('good', 'another passphrase', { name: 'Work', colour: 'teal' }, ACK);
    const gistId = db2.slice('mytasks-'.length);
    expect(await listGists()).toMatchObject([{ gistId: first.gistId }, { db: db2, gistId, label: { name: 'Work', colour: 'teal' } }]);
    expect((await loadConfig())?.gistId).toBe(first.gistId);
    expect(await titles()).toEqual(['in the first gist']);
    const opened = await unlockGist('good', gistId, 'another passphrase');
    expect(opened.label).toEqual({ name: 'Work', colour: 'teal' });
    expect(Object.values(opened.list.tables).flat()).toEqual([]);
    expect(opened.list.settings.map((s) => s.key)).toEqual(['gistLabel']);
  });

  it('Add Gist… (FR-19.16): an existing gist needs its passphrase, and gets its new name written in', async () => {
    const other = await createList('good', 'other passphrase', ACK);
    await newDevice();
    const first = await createList('good', 'correct horse', ACK);
    expect((await addableGists('good', [first.gistId])).map((l) => l.id)).toEqual([other.gistId]);
    await expect(unlockGist('good', other.gistId, 'correct horse')).rejects.toMatchObject({ code: 'wrong-passphrase' });
    const opened = await unlockGist('good', other.gistId, 'other passphrase');
    expect(opened.label).toEqual({ name: null, colour: 'grey' });
    await addExistingGist('good', opened, { name: 'Home', colour: 'green' }, ACK);
    expect((await unlockGist('good', other.gistId, 'other passphrase')).label).toEqual({ name: 'Home', colour: 'green' });
    // Added again with its name unchanged: nothing is written.
    const again = await unlockGist('good', other.gistId, 'other passphrase');
    setActiveDbName(dbNameFor(other.gistId));
    await clearConfig();
    setActiveDbName(FIRST_DB);
    const writes = gh.writes;
    await addExistingGist('good', again, again.label, ACK);
    expect(gh.writes).toBe(writes);
    // Already on the device: refused before its new name is written in (v1.11.4).
    await expect(addExistingGist('good', again, { name: 'Elsewhere', colour: 'red' }, ACK)).rejects.toThrow('already on this device');
    expect(gh.writes).toBe(writes);
    expect((await unlockGist('good', other.gistId, 'other passphrase')).label).toEqual({ name: 'Home', colour: 'green' });
  });

  it('Add Gist… writes the new name into the gist as it is now, keeping what another device synced meanwhile (v1.11.7)', async () => {
    const other = await createList('good', 'other passphrase', ACK);
    await newDevice();
    await createList('good', 'correct horse', ACK);
    const opened = await unlockGist('good', other.gistId, 'other passphrase');
    // Another device syncs a new task to that gist while the name is being typed.
    // (A real task record, made by the app here, stands in for the other device's.)
    await repo.createTodo({ title: 'from another device' });
    const [added] = (await readLocal()).tables.todos;
    const tables = { ...opened.list.tables, todos: [...opened.list.tables.todos, added] };
    await writeGist('good', other.gistId, await sealPayload(opened, { ...opened.list, tables }));
    await addExistingGist('good', opened, { name: 'Home', colour: 'green' }, ACK);
    const after = await unlockGist('good', other.gistId, 'other passphrase');
    expect(after.label).toEqual({ name: 'Home', colour: 'green' });
    expect(after.list.tables.todos.map((r) => r.id)).toContain(added.id);
  });

  it('refuses a list from a newer version of the app', async () => {
    const salt = newSalt();
    const key = await deriveKey('correct horse', salt);
    const future = { ...payload(), schema: 99 };
    const id = gh.add({ 'mytasks.json': JSON.stringify(await seal(key, { salt, iterations: 600_000 }, JSON.stringify(future), 'x')) });
    await expect(joinList('good', id, 'correct horse', ACK)).rejects.toMatchObject({ code: 'newer' });
  });
});

describe('syncing a connected device (FR-19.4, FR-19.5)', () => {
  it('pushes local changes and pulls the gist’s', async () => {
    const config = await createList('good', 'correct horse', ACK);
    await repo.createTodo({ title: 'new here' });
    await syncOnce(config);
    // Another device adds one.
    await newDevice();
    const other = await joinList('good', config.gistId, 'correct horse', ACK);
    await repo.createTodo({ title: 'from other device' });
    await syncOnce(other);
    expect(await titles()).toEqual(['from other device', 'new here']);
  });

  it('never applies a damaged file', async () => {
    const config = await createList('good', 'correct horse', ACK);
    await repo.createTodo({ title: 'keep me' });
    gh.gists.get(config.gistId)!.files['mytasks.json'].content = '{"app":"mytasks"}';
    await expect(syncOnce(config)).rejects.toMatchObject({ code: 'malformed' });
    expect(await titles()).toEqual(['keep me']);
    // Replace Gist With This Device writes this device's tasks over it, and syncing carries on (1.28.0).
    sync.connected(config);
    await sync.syncNow();
    expect([sync.status, sync.problem]).toEqual(['error', 'malformed']);
    await sync.replaceGistWithDevice();
    expect([sync.status, sync.problem]).toEqual(['synced', null]);
    expect((await gistList(config)).tables.todos.map((t) => (t as unknown as { title: string }).title)).toEqual(['keep me']);
    // Tasks on this device that fail their check: not uploaded, and logged for Report it.
    const logged = problems.log.length;
    await db.todos.toCollection().modify({ title: 42 as unknown as string });
    await repo.createTodo({ title: 'nudge' });
    await sync.syncNow();
    expect([sync.problem, problems.log.length]).toEqual(['invalid', logged + 1]);
  });
});

/** The gist's list, decrypted, with every table's rows in id order. */
async function gistList(config: DeviceConfig): Promise<Payload> {
  const list = JSON.parse(await unseal(config.key, parseEnvelope(gh.file(config.gistId)!)!)) as Payload;
  return sorted(list);
}

/** A list with every table's rows in id order, for comparing. */
function sorted(list: Payload): Payload {
  const tables = Object.fromEntries(SYNCED_TABLES.map((t) => [t, [...list.tables[t]].sort((a, b) => (a.id < b.id ? -1 : 1))]));
  return { ...list, tables: tables as Payload['tables'], settings: [...list.settings].sort((a, b) => (a.key < b.key ? -1 : 1)) };
}

describe('syncing only what changed (NFR-7)', () => {
  it('only reads the gist when neither it nor this device changed, without decrypting it', async () => {
    const config = await createList('good', 'correct horse', ACK);
    await repo.createTodo({ title: 'one' });
    const mark = await syncOnce(config);
    // The file's length, for Settings › Sync's file size (v1.4.3).
    expect(mark.chars).toBe(gh.file(config.gistId, 'mytasks.json')!.length);
    [gh.reads, gh.writes] = [0, 0];
    // A key that can't open the gist: a sync that decrypted it would fail.
    const wrongKey = await deriveKey('wrong', config.salt, config.iterations);
    expect(await syncOnce({ ...config, key: wrongKey, lastSync: mark })).toEqual({ ...mark, readAt: expect.any(String) });
    expect([gh.reads, gh.writes]).toEqual([1, 0]);
  });

  it('uploads a change here without merging, the same list a full merge gives', async () => {
    const config = await createList('good', 'correct horse', ACK);
    const keep = await repo.createTodo({ title: 'keep' });
    const gone = await repo.createTodo({ title: 'gone' });
    const mark = await syncOnce(config);
    const before = await gistList(config);
    await repo.updateTodoText(keep, { title: 'kept, edited' });
    await repo.deleteTodoForever(gone);
    await repo.createTodo({ title: 'new' });
    [gh.reads, gh.writes] = [0, 0];
    const next = await syncOnce({ ...config, lastSync: mark });
    expect([gh.reads, gh.writes]).toEqual([1, 1]);
    expect(await gistList(config)).toEqual(sorted(mergePayloads(await readLocal(), before).merged));
    // And the next sync finds nothing to do.
    expect(await syncOnce({ ...config, lastSync: next })).toEqual({ ...next, readAt: expect.any(String) });
    expect([gh.reads, gh.writes]).toEqual([2, 1]);
  });

  it('merges in full when another device changed the gist, and corrects a time later than now', async () => {
    const config = await createList('good', 'correct horse', ACK);
    const ahead = await repo.createTodo({ title: 'clock ahead' });
    const mark = await syncOnce(config);
    const mine = await readLocal();
    await newDevice();
    const other = await joinList('good', config.gistId, 'correct horse', ACK);
    await repo.createTodo({ title: 'from other device' });
    await syncOnce(other);
    // Back on the first device.
    await newDevice();
    await applyRemote({ tables: mine.tables, settings: mine.settings });
    expect((await syncOnce({ ...config, lastSync: mark })).iv).not.toBe(mark.iv);
    expect(await titles()).toEqual(['clock ahead', 'from other device']);
    // A time later than now, with the gist unchanged: the full sync corrects it.
    const next = await syncOnce(config);
    await db.todos.update(ahead, { modifiedAt: '2099-01-01T00:00:00.000Z' });
    await syncOnce({ ...config, lastSync: next });
    expect((await db.todos.get(ahead))!.modifiedAt < '2099').toBe(true);
  });
});

describe('the lost-change notice in a sync (FR-19.12)', () => {
  it('reports a title replaced by another device once, and nothing at the next sync', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-11-23T08:00:00Z'));
      const config = await createList('good', 'correct horse', ACK);
      const id = await repo.createTodo({ title: 'Buy milk' });
      const mark = await syncOnce(config);
      vi.setSystemTime(new Date('2026-11-23T09:00:00Z'));
      await repo.updateTodoText(id, { title: 'Milk' });
      const mine = await readLocal();
      // Another device changes the title later.
      await newDevice();
      const other = await joinList('good', config.gistId, 'correct horse', ACK);
      vi.setSystemTime(new Date('2026-11-23T10:00:00Z'));
      await repo.updateTodoText(id, { title: 'Oat milk' });
      await syncOnce(other);
      // Back on the first device, which syncs.
      await newDevice();
      await applyRemote({ tables: mine.tables, settings: mine.settings });
      vi.setSystemTime(new Date('2026-11-23T11:00:00Z'));
      const reported: unknown[] = [];
      const next = await syncOnce({ ...config, lastSync: mark }, undefined, (lost) => reported.push(...lost));
      expect(reported).toEqual([{ kind: 'todo', id, title: 'Oat milk', what: ['title'], deleted: false }]);
      expect(next.readAt).toBe('2026-11-23T11:00:00.000Z');
      // The next sync reports nothing more.
      reported.length = 0;
      await syncOnce({ ...config, lastSync: next }, undefined, (lost) => reported.push(...lost));
      expect(reported).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('changes waiting to sync (FR-19.13)', () => {
  it('counts records changed after the last sync read this device, deletions included', async () => {
    const count = (since: string) =>
      new Promise<number>((resolve) => {
        const stop = changesSince(since).subscribe((n) => n && (stop(), resolve(n)));
        setTimeout(() => (stop(), resolve(0)), 200);
      });
    const keep = await repo.createTodo({ title: 'keep' });
    const gone = await repo.createTodo({ title: 'gone' });
    await new Promise((r) => setTimeout(r, 5));
    const since = new Date().toISOString();
    expect(await count(since)).toBe(0);
    await new Promise((r) => setTimeout(r, 5));
    await repo.updateTodoText(keep, { title: 'kept, edited' });
    await repo.deleteTodoForever(gone);
    expect(await count(since)).toBe(2);
  });
});

describe('Settings › Sync (FR-19.6 to FR-19.8)', () => {
  let config: DeviceConfig;
  beforeEach(async () => {
    config = await createList('good', 'correct horse', ACK);
    sync.connected(config);
  });

  it('Change Passphrase: needs only the new one; other devices then ask for it, told when and where', async () => {
    await sync.syncNow();
    const mark = (await loadConfig())!.lastSync;
    expect(mark).toBeDefined();
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    // No current passphrase: this device's key stands for it, so a forgotten one can be replaced.
    await sync.changePassphrase('new passphrase');
    ua.mockRestore();
    // The next sync here is a full one (NFR-7).
    expect((await loadConfig())!.lastSync).toBeUndefined();
    expect((await loadConfig())!.notesFrom).toBeUndefined();
    // A device still holding the old key finds the gist re-encrypted, even from its last sync's mark,
    // and the note, sealed with that old key, says when and on what kind of device.
    const stale = await syncOnce({ ...config, lastSync: mark }).catch((e: SyncError) => e);
    expect(stale).toMatchObject({ code: 'passphrase', change: { device: 'iphone', changedAt: expect.any(String) } });
    expect(errorText(stale)).toMatch(/^The passphrase was changed on an iPhone, today at \d+:\d\d [AP]M\. Enter the new passphrase/);
    // The new key can't read the note: only devices that haven't had the new passphrase can.
    await expect(readChange(sync.config!, gh.file(config.gistId, CHANGE_FILE)!)).resolves.toBeNull();
    await expect(syncOnce(config)).rejects.toBeInstanceOf(SyncError);
    await expect(syncOnce(config)).rejects.toMatchObject({ code: 'passphrase' });
    sync.connected(config);
    await expect(sync.enterPassphrase('correct horse')).rejects.toMatchObject({ code: 'wrong-passphrase' });
    await sync.enterPassphrase('new passphrase');
    await syncOnce(sync.config!);
  });

  it('the change note is checked field by field, and names only known kinds of device', async () => {
    const note = (body: object) => seal(config.key, config, JSON.stringify(body), '2026-12-11T15:00:00.000Z', 'mytasks-change').then((e) => JSON.stringify(e));
    const good = { format: 1, changedAt: '2026-12-11T15:42:00.000Z', device: 'mac' };
    await expect(readChange(config, await note(good))).resolves.toEqual({ changedAt: good.changedAt, device: 'mac' });
    await expect(readChange(config, await note({ ...good, device: null }))).resolves.toEqual({ changedAt: good.changedAt, device: null });
    for (const bad of [{ ...good, format: 2 }, { ...good, changedAt: 'soon' }, { ...good, device: 'toaster' }, { ...good, device: 7 }]) {
      await expect(readChange(config, await note(bad))).resolves.toBeNull();
    }
    await expect(readChange(config, '{"app":"mytasks-change"}')).resolves.toBeNull();
    const kinds = [
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', 0],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', 5],
      ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36', 0],
      ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/131.0 Mobile Safari/537.36', 5],
      ['Mozilla/5.0 (X11; CrOS x86_64 16093.0.0) Chrome/131.0 Safari/537.36', 0],
    ] as const;
    expect(kinds.map(([ua, touch]) => deviceKind(ua, touch))).toEqual(['mac', 'ipad', 'windows', 'android', null]);
  });

  it('Change Passphrase cut short after the tasks: the change stands, and a sync rewrites the notes', async () => {
    await notesDb.notes.clear();
    await saveNote('2026-11-27', '- secret');
    await sync.syncNow();
    const notesUnder = () => parseEnvelope(gh.file(config.gistId, 'notes.json')!, 'mytasks-notes')!.kdf.salt;
    // The notes write fails: this device keeps the new passphrase, and doesn't blame another device.
    gh.refuse = (files) => files.includes('notes.json');
    await sync.changePassphrase('new passphrase');
    expect([sync.status, sync.problem]).toEqual(['error', 'server']);
    expect(notesUnder()).toBe(config.salt);
    const changed = sync.config!;
    // Another device, still on the old key, enters the new passphrase first: its sync rewrites the notes.
    gh.refuse = null;
    sync.connected(config);
    await sync.enterPassphrase('new passphrase');
    expect([sync.status, sync.problem]).toEqual(['synced', null]);
    expect(notesUnder()).toBe(changed.salt);
    expect(get(notesProblem)).toBeNull();
    // Done with: the old key is no longer kept.
    expect((await loadConfig())!.notesFrom).toBeUndefined();
    await newDevice();
    await notesDb.notes.clear();
    await syncOnce(await joinList('good', config.gistId, 'new passphrase', ACK));
    expect((await readNotes()).map((n) => n.text)).toEqual(['- secret']);
    await notesDb.notes.clear();
  });

  it('Sync Now records problems in the status without losing local changes', async () => {
    await repo.createTodo({ title: 'offline edit' });
    gh.offline = true;
    await sync.syncNow();
    expect(sync.status).toBe('offline');
    gh.offline = false;
    gh.tokens.delete('good');
    await sync.syncNow();
    expect([sync.status, sync.problem]).toEqual(['error', 'token']);
    gh.tokens.set('new', 'gist');
    await sync.changeToken('new');
    expect(sync.status).toBe('synced');
    expect(gh.file(config.gistId)).toBeDefined();
    // A failure on this device isn't blamed on GitHub (1.28.0): storage full has its own
    // message, and anything else is said to be on this device and goes in the problems log.
    const tx = vi.spyOn(db, 'transaction') as unknown as { mockRejectedValueOnce(e: unknown): unknown; mockRestore(): void };
    tx.mockRejectedValueOnce(new DOMException('No room', 'QuotaExceededError'));
    await sync.syncNow();
    expect([sync.status, sync.problem]).toEqual(['error', 'storagefull']);
    expect(syncMessage(sync.status, sync.problem)).toBe('Sync error — storage full');
    tx.mockRejectedValueOnce(new Error('a bug'));
    await sync.syncNow();
    expect([sync.status, sync.problem]).toEqual(['error', 'device']);
    expect(problems.shown).toMatchObject({ where: 'error', message: expect.stringContaining('a bug') });
    tx.mockRestore();
    problems.clear();
    problems.dismiss();
    await sync.syncNow();
    expect(sync.status).toBe('synced');
    expect(await titles()).toEqual(['offline edit']);
  });

  it('Change Token refuses a token from another GitHub account, or one that can’t reach the gist', async () => {
    gh.tokens.set('theirs', 'gist');
    gh.logins.set('theirs', 'someone-else');
    await expect(sync.changeToken('theirs')).rejects.toMatchObject({ code: 'otheraccount' });
    // A deleted gist can't be checked, so the token is refused too.
    gh.tokens.set('mine', 'gist');
    gh.gists.delete(config.gistId);
    await expect(sync.changeToken('mine')).rejects.toMatchObject({ code: 'unreachable' });
    expect((await loadConfig())!.token).toBe('good');
  });

  it('Change Token also gives the new token to the device’s other gists that used the old one, once checked (v1.11.5)', async () => {
    const label = (name: string) => ({ name, colour: 'blue' }) as const;
    const shared = await addNewGist('good', 'second passphrase', label('Work'), ACK);
    const gone = await addNewGist('good', 'third passphrase', label('Gone'), ACK);
    gh.gists.delete(gone.slice('mytasks-'.length));
    gh.tokens.set('own', 'gist');
    const separate = await addNewGist('own', 'fourth passphrase', label('Own'), ACK);
    // One that can't be checked now (GitHub unreachable for it): kept on the old token, and named (1.28.0).
    const busy = await addNewGist('good', 'fifth passphrase', label('Busy'), ACK);
    const busyId = busy.slice('mytasks-'.length);
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).includes(busyId) ? Promise.reject(new TypeError('Load failed')) : gh.fetch(input, init));
    gh.tokens.set('new', 'gist');
    await sync.changeToken('new');
    vi.stubGlobal('fetch', gh.fetch);
    expect(sync.tokenSkipped).toEqual([busy]);
    const tokenOf = async (dbName: string) => {
      setActiveDbName(dbName);
      const token = (await loadConfig())!.token;
      setActiveDbName(FIRST_DB);
      return token;
    };
    expect(await tokenOf(FIRST_DB)).toBe('new');
    // Same old token, and the new one reaches it: changed too, its next sync a full one.
    expect(await tokenOf(shared)).toBe('new');
    // The new token can't reach it: it keeps its own. Added with another token: untouched.
    expect(await tokenOf(gone)).toBe('good');
    expect(await tokenOf(separate)).toBe('own');
    expect(await tokenOf(busy)).toBe('good');
  });

  it('Recreate Gist: a deleted gist is made again from this device', async () => {
    await repo.createTodo({ title: 'survivor' });
    gh.gists.delete(config.gistId);
    await sync.syncNow();
    expect(sync.problem).toBe('notfound');
    const old = (await loadConfig())!;
    expect(await sync.recreateGist()).toBe('created');
    const remade = sync.config!.gistId;
    // A second device still on the deleted gist joins the one made again, and merges (1.28.0).
    await newDevice();
    await saveConfig(old);
    sync.connected(old);
    await repo.createTodo({ title: 'on the other device' });
    const count = gh.gists.size;
    expect(await sync.recreateGist()).toBe('joined');
    expect([sync.config!.gistId, gh.gists.size, sync.status]).toEqual([remade, count, 'synced']);
    expect(await titles()).toEqual(['on the other device', 'survivor']);
    await newDevice();
    await joinList('good', remade, 'correct horse', ACK);
    expect(await titles()).toEqual(['on the other device', 'survivor']);
  });

  it('Disconnect forgets this device’s settings and list', async () => {
    await repo.createTodo({ title: 'x' });
    await sync.disconnect();
    expect(await loadConfig()).toBeNull();
    await db.open();
    expect(await db.todos.count()).toBe(0);
    expect(gh.file(config.gistId)).toBeDefined();
  });
});

describe('coming back online (FR-19.5)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps trying while offline, so the status clears without Sync Now', async () => {
    const config = await createList('good', 'correct horse', ACK);
    sync.connected(config);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    gh.offline = true;
    await sync.syncNow();
    expect(sync.status).toBe('offline');
    // Still offline at the first retry: it stays offline and tries again.
    await vi.advanceTimersByTimeAsync(OFFLINE_RETRY_MS);
    await vi.waitFor(() => expect(sync.status).toBe('offline'));
    // Back online, with no event and no change: the next retry gets through.
    // The retry is quiet, so the status never flickers to Syncing….
    gh.offline = false;
    const seen: string[] = [];
    const watch = setInterval(() => seen.push(sync.status), 1);
    await vi.advanceTimersByTimeAsync(OFFLINE_RETRY_MS);
    await vi.waitFor(() => expect(sync.status).toBe('synced'));
    clearInterval(watch);
    expect(seen).not.toContain('syncing');
    // Once synced, nothing more is scheduled.
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('a device coming back with an older copy (FR-3.5, FR-19.4)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs the return check after the sync, so what another device completed stays completed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-20T09:00:00'));
    const config = await createList('good', 'correct horse', ACK);
    const dated = await repo.createTodo({ title: 'starts tomorrow', start: 'unscheduled', startDate: '2026-11-21' });
    const daily = await repo.createTodo({ title: 'daily' });
    await repo.setRepeat(daily, {
      mode: 'fixed', unit: 'day', interval: 1, weekdays: [], days: [], month: null,
      endCount: null, endDate: null, made: 0, deadlineDays: null, paused: false,
    }, '2026-11-21');
    await syncOnce(config);
    // This device then sits unopened, keeping that copy.
    const older = await readLocal();
    // Next morning another device completes the dated task and the day's repeat copy.
    vi.setSystemTime(new Date('2026-11-21T09:00:00'));
    await repo.sweepRules();
    const copy = (await db.todos.toArray()).find((t) => t.repeatOf === daily)!;
    await repo.setTodoStatus(dated, 'completed');
    await repo.setTodoStatus(copy.id, 'completed');
    await syncOnce(config);
    // That evening this device comes back with its older copy.
    await adoptRemote(older);
    vi.setSystemTime(new Date('2026-11-21T18:00:00'));
    sync.connected(config);
    await returnCheck();
    expect((await db.todos.get(dated))!.status).toBe('completed');
    expect((await db.todos.get(copy.id))!.status).toBe('completed');
    // The gist keeps the completions too.
    await newDevice();
    await syncOnce(await joinList('good', config.gistId, 'correct horse', ACK));
    expect((await db.todos.get(dated))!.status).toBe('completed');
    expect((await db.todos.get(copy.id))!.status).toBe('completed');
  });

  it('at launch, waits for the settings to be read and joins the launch sync', async () => {
    await createList('good', 'correct horse', ACK);
    const reads = gh.reads;
    const engine = new SyncEngine();
    void engine.start();
    await engine.settled();
    expect(engine.status).toBe('synced');
    expect(gh.reads).toBe(reads + 1);
    // Not connected: nothing to wait for.
    await expect(new SyncEngine().settled()).resolves.toBeUndefined();
  });
});

describe('sidebar sync status (FR-19.8)', () => {
  it('keeps the bottom line to the last sync, or Syncing…', () => {
    const at = '2026-11-12T14:40:00Z';
    expect(syncedLine('synced', at)).toBe(`Synced ${clock(new Date(at))}`);
    expect(syncedLine('idle', at)).toBe(`Synced ${clock(new Date(at))}`);
    expect(syncedLine('offline', at)).toBe(`Synced ${clock(new Date(at))}`);
    expect(syncedLine('error', at)).toBe(`Synced ${clock(new Date(at))}`);
    expect(syncedLine('syncing', at)).toBe('Syncing…');
    expect(syncedLine('idle', null)).toBe('Not synced yet');
  });

  it('puts being offline or a problem in a message above it', () => {
    expect(syncMessage('idle', null)).toBeNull();
    expect(syncMessage('synced', null)).toBeNull();
    expect(syncMessage('syncing', null)).toBeNull();
    expect(syncMessage('offline', null)).toBe('Offline — changes saved on this device');
    // With changes waiting to sync (FR-19.13).
    expect(syncMessage('offline', null, null, 1)).toBe('Offline · 1 change not synced');
    expect(syncMessage('offline', null, null, 3)).toBe('Offline · 3 changes not synced');
    expect(syncMessage('error', 'token')).toBe('Sync error — token rejected');
    expect(syncMessage('error', 'passphrase')).toBe('Passphrase changed');
    // A newer version's tasks: a reload alone doesn't update, so the step names Restart or closing it (1.28.0).
    expect(syncMessage('error', 'newer')).toBe('Update needed — restart My Tasks');
    expect(problemText('newer')).toContain('Click Restart on the Update available banner when it shows, or close My Tasks completely');
    expect(backupProblemText('newer')).toContain(UPDATE_STEP);
  });
});
