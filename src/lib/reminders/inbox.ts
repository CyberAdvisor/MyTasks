/**
 * Adding tasks with Siri (FR-21.12). The calendar helper on the Mac reads
 * the Reminders list "My Tasks" and writes what's waiting there to the
 * chosen gist's inbox.json, encrypted with the gist's key (envelope app
 * `mytasks-inbox`). Inside:
 * `{ format: 1, list, mac, day, entries: [{ id, title, notes, at, date?, time?, repeat? }] }`,
 * where `id` is the task's id, made by the helper from its reminder's
 * iCloud-wide id, and `day` the day the helper last wrote it: it writes at
 * least once a day, so a file over a day old means the helper has stopped.
 *
 * After each sync the engine hands the file over (`receiveInbox`), and the
 * entries not yet here are added to the Inbox as one undo step
 * (repo.addCaptured), through Import's rows: a date as the start date, a
 * time as the reminder, a repeat as a repeating task. A reminder with none
 * of these has "on", "every" and "at" read from its title (FR-1.12); its
 * other words (p1, #, @, +) stay as typed. The helper deletes each reminder
 * once its task, or its deletion's record (Undo), is in the gist. The app
 * never writes the file.
 */
import { writable, type Readable } from 'svelte/store';
import { addCaptured } from '../db/repo';
import { parseEnvelope, unseal } from '../sync/crypto';
import { isId, isLocalDate, isRepeatRule, isTimestamp } from '../sync/validate';
import { readTitle, removeWords, type TitleWordKind } from '../model/titleWords';
import { isReminderAt, isReminderTime, reminderAt } from '../model/reminder';
import { formatShort, localDay, today } from '../model/dates';
import { TaskLimitError, limitRefusal } from '../model/limits';
import { problems } from '../state/problems.svelte';
import type { ImportRow } from '../import/rows';
import type { ID, LocalDate, RepeatRule } from '../model/types';

/** One reminder waiting in "My Tasks", as inbox.json holds it. */
export interface Captured {
  id: ID;
  title: string;
  notes: string;
  /** When it was added in Reminders, as toISOString writes it ('' when unknown). */
  at: string;
  /** Its date, the task's start date. */
  date?: LocalDate;
  /** Its time, the task's reminder: "HH:MM". */
  time?: string;
  /** Its repeat, read by the helper from Reminders' rule. */
  repeat?: RepeatRule;
}

/** The inbox file's contents, checked. */
export interface InboxFile {
  /** The Reminders list it's read from ("My Tasks"). */
  list: string;
  entries: Captured[];
}

/** The most entries read from one file; more wait for the next. */
export const MAX_CAPTURED = 200;
/** A helper whose file is older than this has stopped (the problem line). */
export const CAPTURE_STALE_MS = 24 * 60 * 60 * 1000;
/** The words a title's reading may take for a captured reminder: dates, repeats and times only. */
const TITLE_KINDS: readonly TitleWordKind[] = ['start', 'reminder', 'repeat'];

const isText = (v: unknown, max = 100_000): v is string => typeof v === 'string' && v.length <= max;

/** The entries in a decrypted inbox.json; an entry that fails a check is left out, and a file that isn't format 1 is null. */
export function readInbox(x: unknown): InboxFile | null {
  const file = x as { format?: unknown; list?: unknown; entries?: unknown } | null;
  if (!file || typeof file !== 'object' || file.format !== 1 || !Array.isArray(file.entries) || !isText(file.list, 200)) return null;
  const entries: Captured[] = [];
  for (const e of (file.entries as Record<string, unknown>[]).slice(0, MAX_CAPTURED)) {
    if (!e || typeof e !== 'object' || !isId(e.id) || !isText(e.title) || !isText(e.notes)) continue;
    if (e.at !== '' && !isTimestamp(e.at)) continue;
    if (e.date !== undefined && !isLocalDate(e.date)) continue;
    if (e.time !== undefined && (!isReminderTime(e.time) || e.date === undefined)) continue;
    if (e.repeat !== undefined && (!isRepeatRule(e.repeat) || e.date === undefined)) continue;
    entries.push({
      id: e.id as ID,
      title: e.title as string,
      notes: e.notes as string,
      at: e.at as string,
      ...(e.date !== undefined ? { date: e.date as LocalDate } : {}),
      ...(e.time !== undefined ? { time: e.time as string } : {}),
      ...(e.repeat !== undefined ? { repeat: e.repeat as RepeatRule } : {}),
    });
  }
  return { list: file.list as string, entries };
}

/** An Import row for one captured reminder (FR-12.9's fields), in the Inbox. */
function row(line: number, c: Captured, ref: LocalDate, now: Date): ImportRow {
  let title = c.title;
  let date = c.date ?? null;
  let reminder = c.date && c.time ? reminderAt(c.date, c.time) : null;
  let repeat = c.repeat ? { rule: c.repeat, first: c.date ?? null } : null;
  if (!c.date && !c.repeat) {
    // Nothing set in Reminders: read "on", "every" and "at" from the title.
    const read = readTitle(c.title, {
      ref,
      now,
      tags: [],
      contexts: [],
      projects: [],
      remindersOn: true,
      template: false,
      deadline: null,
      startDate: null,
    });
    const words = read.words.filter((w) => TITLE_KINDS.includes(w.kind));
    const rest = removeWords(c.title, words);
    if (words.length && rest.trim()) {
      title = rest;
      const f = read.fields;
      repeat = f.repeat && words.some((w) => w.kind === 'repeat') ? f.repeat : null;
      date = words.some((w) => w.kind === 'start') ? (f.startDate ?? null) : null;
      if (repeat && !date) date = repeat.first;
      const r = words.some((w) => w.kind === 'reminder') ? f.reminder : undefined;
      reminder = r && isReminderAt(r) ? r : r && date ? reminderAt(date, r) : null;
      if (reminder && !date) date = reminder.slice(0, 10);
    }
  }
  return {
    line,
    type: 'task',
    id: null,
    parentId: null,
    title,
    notes: c.notes,
    area: null,
    project: null,
    heading: null,
    tags: [],
    start: date ? 'date' : 'inbox',
    startDate: date,
    deadline: null,
    reminder,
    priority: null,
    context: null,
    checked: false,
    status: 'open',
    completedDate: null,
    createdDate: c.at ? localDay(c.at) : null,
    repeat: repeat?.rule ?? null,
    repeatFirst: repeat ? (repeat.first ?? date) : null,
    taskAbove: null,
  };
}

/** The rows to add for the entries, each with its task's id. */
export function capturedRows(entries: Captured[], ref: LocalDate, now = new Date()): { row: ImportRow; id: ID }[] {
  return entries.map((c, i) => ({ row: row(i + 2, c, ref, now), id: c.id }));
}

/** The message for the tasks added: "Added from Reminders: Buy milk", or "3 tasks added from Reminders". */
export function addedMessage(titles: string[]): string {
  return titles.length === 1 ? `Added from Reminders: ${titles[0] || 'Untitled task'}` : `${titles.length} tasks added from Reminders`;
}

/** The problem line's message once the helper has stopped writing (FR-25.2). */
export function staleMessage(updatedAt: string): string {
  return `Reminders for My Tasks aren't being taken in: the calendar helper hasn't run since ${formatShort(localDay(updatedAt))}.`;
}

const listeners = new Set<(message: string) => void>();

/** Call `fn` with the message whenever tasks are added from Reminders (the toast, with Undo). Returns a function that stops it. */
export function onCaptured(fn: (message: string) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const info = writable<{ list: string } | null>(null);

/** The open gist's capture list while the helper takes tasks into it, for Settings › Calendar Events; null otherwise. */
export const captureInfo: Readable<{ list: string } | null> = { subscribe: info.subscribe };

/** The message the problem line shows for capture now, so it's logged once, not on every sync. */
let shownMessage: string | null = null;

function problem(message: string | null): void {
  if (message === shownMessage) return;
  shownMessage = message;
  if (message) problems.record('capture', message);
  else problems.succeeded('capture');
}

/**
 * After a sync read the gist: add the tasks waiting in Reminders, from the
 * gist's inbox.json (null when it has none). Never fails the sync: a file
 * that can't be opened is left alone. A helper that hasn't written for a
 * day, or the task limit, shows on the problem line until it clears.
 */
export async function receiveInbox(keys: { key: CryptoKey }, file: string | null, now = Date.now()): Promise<void> {
  if (file === null) {
    info.set(null);
    problem(null);
    return;
  }
  try {
    const env = parseEnvelope(file, 'mytasks-inbox');
    if (!env) return;
    const inbox = readInbox(JSON.parse(await unseal(keys.key, env)));
    if (!inbox) return;
    info.set({ list: inbox.list });
    const stale = isTimestamp(env.updatedAt) && now - Date.parse(env.updatedAt) > CAPTURE_STALE_MS;
    let limit: string | null = null;
    if (inbox.entries.length) {
      try {
        const titles = await addCaptured(capturedRows(inbox.entries, today(), new Date(now)));
        if (titles.length) for (const l of listeners) l(addedMessage(titles));
      } catch (e) {
        if (!(e instanceof TaskLimitError)) throw e;
        limit = `Reminders for My Tasks are waiting: ${limitRefusal(e.count, e.adding)}`;
      }
    }
    problem(limit ?? (stale ? staleMessage(env.updatedAt) : null));
  } catch (e) {
    console.error('Reading the reminders added with Siri failed', e);
  }
}
