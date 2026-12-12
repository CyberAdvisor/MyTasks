/**
 * Ticks in Apple Reminders (FR-21.11). The calendar helper on the Mac writes
 * ticks.json to each gist: the tasks whose reminders were ticked in its
 * Reminders list, encrypted with the gist's key (envelope app
 * `mytasks-ticks`). Inside: `{ format: 1, ticks: [{ task, at, day? }] }`,
 * where `at` is when the reminder was ticked and `day`, for a repeating
 * task's one repeating reminder, the day it was for (the copy for that day
 * is completed).
 *
 * After each sync the engine hands the file over (`receiveTicks`), and the
 * tasks still open are completed at the tick's time, as one undo step
 * (repo.completeTicked). The file is read on every sync, since a tick
 * already applied finds its task closed and is skipped; the helper drops a
 * tick once its task is closed, or after 30 days. The app never writes it.
 */
import { writable, type Readable } from 'svelte/store';
import { completeTicked } from '../db/repo';
import { DecryptError, parseEnvelope, unseal } from '../sync/crypto';
import { problems } from '../state/problems.svelte';
import { isId, isLocalDate, isTimestamp } from '../sync/validate';
import type { ID, LocalDate } from '../model/types';

/** One task ticked in Reminders. */
export interface Tick {
  task: ID;
  /** When it was ticked, as toISOString writes it. */
  at: string;
  /** For a repeating task's reminder: the day whose copy is completed. */
  day?: LocalDate;
}

/** The ticks in a decrypted ticks.json; an entry that fails a check is left out, and a file that isn't format 1 holds none. */
export function readTicks(x: unknown): Tick[] {
  const file = x as { format?: unknown; ticks?: unknown } | null;
  if (!file || typeof file !== 'object' || file.format !== 1 || !Array.isArray(file.ticks)) return [];
  const out: Tick[] = [];
  for (const t of file.ticks as Record<string, unknown>[]) {
    if (!t || typeof t !== 'object' || !isId(t.task) || !isTimestamp(t.at)) continue;
    if (t.day !== undefined && !isLocalDate(t.day)) continue;
    out.push({ task: t.task as ID, at: t.at as string, ...(t.day !== undefined ? { day: t.day as LocalDate } : {}) });
  }
  return out;
}

/** The message for the tasks completed: "Completed in Reminders: Call Sam", or "3 tasks completed in Reminders". */
export function tickedMessage(titles: string[]): string {
  return titles.length === 1 ? `Completed in Reminders: ${titles[0] || 'Untitled task'}` : `${titles.length} tasks completed in Reminders`;
}

const listeners = new Set<(message: string) => void>();

/** Call `fn` with the message whenever ticks complete tasks (the toast, with Undo). Returns a function that stops it. */
export function onTicked(fn: (message: string) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const writtenAt = writable<string | null>(null);

/**
 * When the helper last wrote this gist's ticks.json (its envelope's time,
 * readable without decrypting), or null when the gist has none or no sync
 * has read it yet. Settings › Sync shows the later of this and the calendar
 * file's time as the helper's last update.
 */
export const ticksWrittenAt: Readable<string | null> = { subscribe: writtenAt.subscribe };

/**
 * Why the last ticks.json couldn't be applied (1.28.0), for Settings ›
 * Calendar and reminders; null when it was, or there was none:
 * - `passphrase`: written with another passphrase (the helper's setup needs
 *   running again with the new one);
 * - `unreadable`: not a ticks file this version can read;
 * - `device`: read, but completing the tasks failed on this device.
 * Until it clears, ticking a reminder doesn't complete its task.
 */
export type TicksProblem = 'passphrase' | 'unreadable' | 'device';

const problem = writable<TicksProblem | null>(null);
export const ticksProblem: Readable<TicksProblem | null> = { subscribe: problem.subscribe };

/**
 * After a sync read the gist: complete the tasks ticked in Reminders, from
 * the gist's ticks.json (null when it has none). Never fails the sync; a
 * file that can't be applied sets ticksProblem, and an unreadable file or a
 * failure on this device is also logged in Something went wrong (1.28.0).
 */
export async function receiveTicks(keys: { key: CryptoKey; salt: string; iterations: number }, file: string | null): Promise<void> {
  if (file === null) {
    writtenAt.set(null);
    problem.set(null);
    return;
  }
  const env = parseEnvelope(file, 'mytasks-ticks');
  writtenAt.set(env && isTimestamp(env.updatedAt) ? env.updatedAt : null);
  if (!env) return fail('unreadable', new Error('ticks.json is not a ticks file this version can read'));
  if (env.kdf.salt !== keys.salt || env.kdf.iterations !== keys.iterations) return fail('passphrase');
  let ticks: Tick[];
  try {
    ticks = readTicks(JSON.parse(await unseal(keys.key, env)));
  } catch (e) {
    return fail(e instanceof DecryptError ? 'passphrase' : 'unreadable', e instanceof DecryptError ? undefined : e);
  }
  try {
    const titles = ticks.length ? await completeTicked(ticks) : [];
    problem.set(null);
    if (titles.length) for (const l of listeners) l(tickedMessage(titles));
  } catch (e) {
    fail('device', e);
  }
}

function fail(kind: TicksProblem, e?: unknown): void {
  problem.set(kind);
  if (e !== undefined) problems.record('error', e);
}
