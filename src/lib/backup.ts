/**
 * Back up and restore (FR-12.8): the backup file, and the checks a file
 * must pass before Restore replaces anything.
 *
 * The file is unencrypted JSON: a header saying what it is (`format`,
 * `formatVersion`, `schema`, when it was saved and by which version), then
 * the same tables and synced settings the gist holds (sync/payload.ts), and
 * from format version 2 the gist's daily notes (`notes`, as notes.json holds
 * them, FR-24.1). It is built only from the synced tables, in one
 * transaction (readLocal), and the notes database, so it never holds the
 * token, the gist id or the key, which live in the separate `mytasks-device`
 * database. Saving needs no network, so it works whatever state the gist is
 * in.
 *
 * A version 1 file (no notes) still restores, leaving the notes as they are.
 * Each part keeps its own 5 MB limit, as in the gist: the tasks' part and the
 * notes' part are each checked against MAX_FILE_CHARS.
 *
 * Restoring the file is SyncEngine.restore (sync/sync.svelte.ts).
 */
import { MAX_FILE_CHARS } from './sync/crypto';
import { UPDATE_STEP } from './sync/messages';
import { MAX_TASKS, formatCount } from './model/limits';
import { SyncError, checkList } from './sync/cycle';
import { readLocal } from './sync/local';
import type { Payload } from './sync/payload';
import { nowIso } from './model/ids';
import { VERSION } from './version';
import type { BaseRecord, Todo } from './model/types';
import { datedOutOfDeferred } from './model/lists';
import type { Browser } from './pwa/platform';
import { gistFileName, type GistLabel } from './model/settings';
import { readNotesFile, type DayNote } from './notes/model';
import { readNotes } from './notes/store';

/** What a backup file says it is. */
export const BACKUP_FORMAT = 'mytasks-backup';

/** The layout of the file around the list; raise it if the header changes. 2 added `notes`. */
export const BACKUP_FORMAT_VERSION = 2;

/** A backup file as written. */
export interface BackupFile extends Payload {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  /** When it was saved (ISO). */
  savedAt: string;
  /** The app version that saved it. */
  appVersion: string;
  /** The daily notes and their tombstones, oldest day first (format version 2). */
  notes?: DayNote[];
}

/** A backup file that passed every check, ready to restore. */
export interface Backup {
  /** The list, upgraded to this version's schema. */
  list: Payload;
  savedAt: string;
  /** The daily notes, or null for a version 1 file, whose restore leaves the notes as they are. */
  notes: DayNote[] | null;
}

/**
 * Why a file can't be restored:
 * - `toolarge`: its tasks or its notes over 5 MB, larger than the gist can hold
 * - `toomany`: more tasks than the limit (MAX_TASKS, NFR-7)
 * - `notbackup`: not JSON, or not a My Tasks backup file
 * - `newer`: saved by a newer version of My Tasks
 * - `invalid`: a My Tasks backup that fails the checks
 */
type BackupProblem = 'toolarge' | 'toomany' | 'notbackup' | 'newer' | 'invalid';

export class BackupError extends Error {
  constructor(readonly code: BackupProblem) {
    super(`Backup refused: ${code}`);
  }
}

/** The message for a refused file. Nothing on the device has changed. */
export function backupProblemText(code: BackupProblem): string {
  const unchanged = 'Nothing was changed.';
  switch (code) {
    case 'toolarge':
      return `This file is over 5 MB, too large to restore. ${unchanged}`;
    case 'toomany':
      return `This backup has more than ${formatCount(MAX_TASKS)} tasks, the most My Tasks can sync. ${unchanged}`;
    case 'notbackup':
      return `This file isn’t a My Tasks backup. ${unchanged}`;
    case 'newer':
      return `This backup was saved by a newer version of My Tasks, so this one must update first. ${UPDATE_STEP} Then try again. ${unchanged}`;
    case 'invalid':
      return `This backup is damaged or has been edited, so it can’t be restored. ${unchanged}`;
  }
}

/** The file's name, from the gist's name and when it was saved: My Tasks Work backup 2026-11-13 1150.json. */
export function backupFileName(at: Date, gist: GistLabel): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `My Tasks ${gistFileName(gist)} backup ${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())} ${p(at.getHours())}${p(at.getMinutes())}.json`;
}

/** The backup file's text, from one consistent snapshot of this device. */
export async function buildBackup(savedAt = nowIso()): Promise<string> {
  const list = await readLocal();
  const notes = await readNotes();
  const file: BackupFile = { format: BACKUP_FORMAT, formatVersion: BACKUP_FORMAT_VERSION, savedAt, appVersion: VERSION, ...list, notes };
  return JSON.stringify(file, null, 1);
}

/**
 * Check a file's text completely, changing nothing: its size, that it is a
 * My Tasks backup, its format and schema (an older schema is upgraded, a
 * newer one refused), and every record and setting with the same checks as
 * the gist (sync/validate.ts). Throws BackupError.
 */
export function readBackup(text: string): Backup {
  // Both parts at their limit, with room for the header; each part is checked below.
  if (text.length > 2 * MAX_FILE_CHARS + 1024) throw new BackupError('toolarge');
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new BackupError('notbackup');
  }
  const f = file as Partial<BackupFile> | null;
  if (!f || typeof f !== 'object' || Array.isArray(f) || f.format !== BACKUP_FORMAT) throw new BackupError('notbackup');
  if (!Number.isInteger(f.formatVersion) || (f.formatVersion as number) < 1) throw new BackupError('invalid');
  if ((f.formatVersion as number) > BACKUP_FORMAT_VERSION) throw new BackupError('newer');
  if (typeof f.savedAt !== 'string' || Number.isNaN(Date.parse(f.savedAt))) throw new BackupError('invalid');
  const { app, schema, tables, settings } = f;
  if (JSON.stringify({ app, schema, tables, settings }).length > MAX_FILE_CHARS) throw new BackupError('toolarge');
  const notes = f.formatVersion === 1 ? null : readNotesFile({ format: 1, notes: f.notes });
  if (f.formatVersion !== 1 && !notes) throw new BackupError('invalid');
  if (notes && JSON.stringify(notes).length > MAX_FILE_CHARS) throw new BackupError('toolarge');
  let list: Payload;
  try {
    list = checkList({ app, schema, tables, settings });
  } catch (e) {
    if (e instanceof SyncError && e.code === 'newer') throw new BackupError('newer');
    throw new BackupError('invalid');
  }
  if (list.tables.todos.filter((t) => t.deletedAt === null).length > MAX_TASKS) throw new BackupError('toomany');
  delete list.upgradedFrom;
  // A dated task or project in Deferred comes back scheduled (datedOutOfDeferred).
  const fix = (r: BaseRecord): BaseRecord => {
    const change = r.deletedAt === null ? datedOutOfDeferred(r as Todo) : null;
    return change ? { ...r, ...change } : r;
  };
  list = { ...list, tables: { ...list.tables, todos: list.tables.todos.map(fix), projects: list.tables.projects.map(fix) } };
  return { list, savedAt: f.savedAt, notes };
}

/** What a backup holds, for the restore confirmation. */
export interface BackupCounts {
  tasks: number;
  projects: number;
  areas: number;
  /** Daily notes, for a file that has them (format version 2). */
  notes?: number;
}

/** What a list holds, and its notes when given, not counting deleted records or cleared days. */
export function countsOf(list: Payload, notes: DayNote[] | null = null): BackupCounts {
  const live = (rows: BaseRecord[]) => rows.filter((r) => !r.deletedAt).length;
  const counts: BackupCounts = { tasks: live(list.tables.todos), projects: live(list.tables.projects), areas: live(list.tables.areas) };
  if (notes) counts.notes = notes.filter((n) => !n.deletedAt).length;
  return counts;
}

/** "142 tasks, 9 projects and 3 areas", or "…, 3 areas and 40 daily notes". */
export function countsText(c: BackupCounts): string {
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
  const parts = [n(c.tasks, 'task'), n(c.projects, 'project'), n(c.areas, 'area')];
  if (c.notes !== undefined) parts.push(n(c.notes, 'daily note'));
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/**
 * How Save Backup hands the file over: the share sheet in the installed
 * iPhone and iPad app, where a download has nowhere to go (to be confirmed
 * in device testing), otherwise an ordinary download.
 */
export function saveMethod(browser: Browser, standalone: boolean, canShareFiles: boolean): 'share' | 'download' {
  return browser === 'ios' && standalone && canShareFiles ? 'share' : 'download';
}
