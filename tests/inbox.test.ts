/**
 * Adding tasks with Siri (FR-21.12): the helper's inbox.json, read and
 * checked, and the tasks it adds to the Inbox. The fixture
 * helper/testdata/inbox-envelope.json was written by helper/calendar_sync.py,
 * whose own tests check it still writes that file byte for byte.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import fixture from '../helper/testdata/inbox-envelope.json?raw';
import { db } from '../src/lib/db/database';
import { clearUndo, undo } from '../src/lib/db/history';
import { addDays, today, weekday } from '../src/lib/model/dates';
import { MAX_TASKS } from '../src/lib/model/limits';
import type { RepeatRule } from '../src/lib/model/types';
import { KDF_ITERATIONS, deriveKey, parseEnvelope, seal, unseal } from '../src/lib/sync/crypto';
import { problems } from '../src/lib/state/problems.svelte';
import { addedMessage, captureInfo, onCaptured, readInbox, receiveInbox, staleMessage, type Captured } from '../src/lib/reminders/inbox';

/** The task id the helper makes from a reminder's iCloud-wide id (also checked in helper/test_reminders.py). */
const SIRI_TASK = '4d27ccbe-a5f8-871c-9652-5072de589c14';
const SALT = 'AAAAAAAAAAAAAAAAAAAAAA==';
const AT = '2026-12-06T17:00:00.000Z';

const weekly = (weekdays: number[]): RepeatRule => ({
  mode: 'fixed', unit: 'week', interval: 1, weekdays, days: [], month: null,
  endCount: null, endDate: null, made: 0, deadlineDays: null, paused: false,
});
let n = 0;
/** A captured reminder with a fresh id. */
const entry = (over: Partial<Captured> = {}): Captured => ({
  id: `0193a4b2-7c11-7000-8000-${String(++n).padStart(12, '0')}`, title: 'Buy milk', notes: '', at: AT, ...over,
});

let key: CryptoKey;
/** inbox.json as the helper writes it, sealed `minutesAgo` before now. */
async function file(entries: Captured[], minutesAgo = 1): Promise<string> {
  const at = new Date(Date.now() - minutesAgo * 60_000).toISOString();
  const env = await seal(key, { salt: SALT, iterations: KDF_ITERATIONS }, JSON.stringify({ format: 1, list: 'My Tasks', mac: 'Mini', day: today(), entries }), at);
  return JSON.stringify({ ...env, app: 'mytasks-inbox' });
}
const inboxTasks = () => db.todos.filter((t) => !t.deletedAt && t.repeatOf === null).toArray();

beforeEach(async () => {
  await db.delete();
  await db.open();
  clearUndo();
  problems.dismiss();
  key ??= await deriveKey('a passphrase', SALT);
});

describe('inbox.json from the helper', () => {
  it('opens with the gist passphrase as the inbox file, never as another', async () => {
    const env = parseEnvelope(fixture, 'mytasks-inbox')!;
    expect(env).not.toBeNull();
    expect(parseEnvelope(fixture)).toBeNull();
    expect(parseEnvelope(fixture, 'mytasks-ticks')).toBeNull();
    const inbox = readInbox(JSON.parse(await unseal(await deriveKey('correct horse battery staple', env.kdf.salt), env)))!;
    expect(inbox.list).toBe('My Tasks');
    expect(inbox.entries.map((e) => e.id)[0]).toBe(SIRI_TASK);
    expect(inbox.entries[1]).toMatchObject({ title: 'Take out the trash', date: '2026-12-07', time: '19:00', repeat: weekly([1]) });
  });

  it('checks every entry, leaving out one that fails', () => {
    const good = entry();
    const file = (entries: unknown[], over = {}) => ({ format: 1, list: 'My Tasks', entries, ...over });
    const bad = [
      { ...good, id: '' },
      { ...good, title: 3 },
      { ...good, at: 'yesterday' },
      { ...good, date: '2026-02-30' },
      { ...good, time: '09:00' }, // a time with no date
      { ...good, date: '2026-12-07', time: '9am' },
      { ...good, date: '2026-12-07', repeat: { ...weekly([1]), unit: 'fortnight' } },
      { ...good, repeat: weekly([1]) }, // a repeat with no date
      null,
    ];
    expect(readInbox(file([good, ...bad]))!.entries).toEqual([good]);
    expect(readInbox(file([good], { format: 2 }))).toBeNull();
    expect(readInbox(file([good], { list: 'x'.repeat(201) }))).toBeNull();
  });

  it('adds what waits to the Inbox as one undo step, once, and Undo keeps it from coming back', async () => {
    const said: string[] = [];
    const stop = onCaptured((m) => said.push(m));
    const ref = today();
    const monday = addDays(ref, (8 - weekday(ref)) % 7 || 7);
    const milk = entry({ notes: 'https://example.com/milk' });
    const rent = entry({ title: 'Pay rent', date: addDays(ref, 3) });
    const call = entry({ title: 'Call', date: addDays(ref, 1), time: '08:00' });
    const trash = entry({ title: 'Take out the trash', date: monday, time: '19:00', repeat: weekly([1]) });
    const inbox = await file([milk, rent, call, trash]);
    await receiveInbox({ key }, inbox);
    expect(get(captureInfo)).toEqual({ list: 'My Tasks' });
    expect(said).toEqual(['4 tasks added from Reminders']);
    expect(await db.todos.get(milk.id)).toMatchObject({ title: 'Buy milk', notes: 'https://example.com/milk', start: 'inbox', startDate: null, reminder: null, projectId: null, areaId: null });
    expect(await db.todos.get(rent.id)).toMatchObject({ startDate: addDays(ref, 3), reminder: null });
    expect(await db.todos.get(call.id)).toMatchObject({ startDate: addDays(ref, 1), reminder: `${addDays(ref, 1)}T08:00` });
    expect(await db.todos.get(trash.id)).toMatchObject({ repeat: weekly([1]), startDate: monday, reminder: '19:00' });
    await receiveInbox({ key }, inbox); // read again at the next sync: already here
    expect(said).toHaveLength(1);
    await undo(); // the whole step
    for (const e of [milk, rent, call, trash]) expect((await db.todos.get(e.id))?.deletedAt).toBeTruthy();
    await receiveInbox({ key }, inbox); // the deletions' records keep them out, and the helper deletes the reminders
    expect(await inboxTasks()).toEqual([]);
    expect(said).toHaveLength(1);
    await receiveInbox({ key }, null); // the gist has none: capture is off
    expect(get(captureInfo)).toBeNull();
    stop();
  });

  it('reads "on", "every" and "at" from a title only when Reminders set none, and nothing else', async () => {
    const ref = today();
    const plain = entry({ title: 'Water ferns every monday at 9am p1 #garden' });
    const dated = entry({ title: 'Pay rent on friday', date: addDays(ref, 2) });
    await receiveInbox({ key }, await file([plain, dated]));
    const ferns = (await db.todos.get(plain.id))!;
    expect(ferns.title).toBe('Water ferns p1 #garden'); // the priority and tag stay as typed
    expect(ferns.repeat).toMatchObject({ unit: 'week', weekdays: [1] });
    expect(ferns.reminder).toBe('09:00');
    expect(ferns.priority).toBeNull();
    expect(await db.todos.get(dated.id)).toMatchObject({ title: 'Pay rent on friday', startDate: addDays(ref, 2) });
  });

  it('adds nothing past the task limit, and says why on the problem line until there is room', async () => {
    await db.todos.bulkAdd(Array.from({ length: MAX_TASKS }, (_, i) => ({ id: `full-${i}`, deletedAt: null }) as never));
    const milk = entry();
    await receiveInbox({ key }, await file([milk]));
    expect(await db.todos.get(milk.id)).toBeUndefined();
    expect(problems.shown).toMatchObject({ where: 'capture' });
    expect(problems.shown!.message).toContain('Reminders for My Tasks are waiting: Another task would take you past');
    await db.todos.delete('full-0');
    await receiveInbox({ key }, await file([milk]));
    expect(await db.todos.get(milk.id)).toBeDefined();
    expect(problems.shown).toBeNull();
  });

  it('shows on the problem line when the helper has not written for a day', async () => {
    await receiveInbox({ key }, await file([], 25 * 60));
    expect(problems.shown).toMatchObject({ where: 'capture' });
    expect(problems.shown!.message).toMatch(/^Reminders for My Tasks aren’t|^Reminders for My Tasks aren't/);
    await receiveInbox({ key }, await file([], 5));
    expect(problems.shown).toBeNull();
    expect(staleMessage('2026-12-06T17:00:00.000Z')).toBe("Reminders for My Tasks aren't being taken in: the calendar helper hasn't run since Dec 6.");
  });

  it('says what was added', () => {
    expect(addedMessage(['Buy milk'])).toBe('Added from Reminders: Buy milk');
    expect(addedMessage([''])).toBe('Added from Reminders: Untitled task');
    expect(addedMessage(['a', 'b', 'c'])).toBe('3 tasks added from Reminders');
  });
});
