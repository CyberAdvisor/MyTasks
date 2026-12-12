/**
 * How the calendar helper on the Mac is doing (1.28.0): helper.json, which
 * it writes to each gist it's set up for, saying when it last read and
 * what's wrong, as codes this file puts into words. It isn't encrypted and
 * holds only a time and codes, so it can be read after a passphrase change.
 * The helper writes it when the problems change, or every few hours
 * (STATUS_HOURS in helper/calendar_sync.py), so a status older than
 * `STALE_HOURS` means the helper hasn't run: the Mac asleep or off, its
 * token refused, or the helper stopped. It can't tell which, so it says so.
 *
 * Helpers before 1.28.0 write no helper.json. When the gist still has
 * calendar events written within OLD_HELPER_DAYS, a helper is running that
 * old (1.28.1): "Mac helper needs updating", with the Guide's steps.
 * Without recent events, nothing is shown (no helper, or one long gone).
 * The sidebar shows the first notice under the sync line (SyncStatus), with
 * Fix opening Settings › Calendar and reminders, which lists them all.
 */
import { derived, writable, type Readable } from 'svelte/store';
import { isTimestamp } from '../sync/validate';
import { formatTimestamp } from '../model/dates';
import { calendar, minuteClock } from './calendar';

/** The file in the gist. */
export const HELPER_STATUS_FILE = 'helper.json';
/** Its "app", as in the helper's STATUS_APP. */
export const HELPER_STATUS_APP = 'mytasks-helper';
/** No status for this long: the helper hasn't run. Long enough that a Mac asleep overnight doesn't count. */
export const STALE_HOURS = 48;
/** The most problem codes read, and the longest code: the helper sends a few short ones. */
export const MAX_PROBLEMS = 10;
export const MAX_CODE_CHARS = 40;
/** Calendar events written within this many days, with no helper.json: a helper from before 1.28.0 is running. */
export const OLD_HELPER_DAYS = 30;

export interface HelperStatus {
  /** When the helper last read, an ISO timestamp. */
  checkedAt: string;
  /** What's wrong, as the helper's codes; empty when nothing is. */
  problems: string[];
  /** The last Resync Reminders it did (reminders/resync.ts): the request's time and when it was done. */
  resync?: { requestedAt: string; doneAt: string };
}

/** One thing to tell the user: a short sidebar line and the full text, with its step, for Settings. */
export interface HelperNotice {
  line: string;
  text: string;
  /** The Guide section on Calendar events that helps: Check that it's working unless given. */
  hash?: 'check' | 'update';
}

/** helper.json's contents, checked field by field; null when there's no file or it doesn't fit. */
export function readHelperStatus(file: string | null): HelperStatus | null {
  if (file === null) return null;
  let v: unknown;
  try {
    v = JSON.parse(file);
  } catch {
    return null;
  }
  if (typeof v !== 'object' || v === null) return null;
  const o = v as Record<string, unknown>;
  if (o.app !== HELPER_STATUS_APP || o.format !== 1 || !isTimestamp(o.checkedAt)) return null;
  if (!Array.isArray(o.problems) || o.problems.length > MAX_PROBLEMS) return null;
  if (!o.problems.every((p) => typeof p === 'string' && p.length > 0 && p.length <= MAX_CODE_CHARS)) return null;
  const out: HelperStatus = { checkedAt: o.checkedAt as string, problems: o.problems as string[] };
  if (Object.hasOwn(o, 'resync')) {
    const r = o.resync as Record<string, unknown> | null;
    if (typeof r !== 'object' || r === null || !isTimestamp(r.requestedAt) || !isTimestamp(r.doneAt)) return null;
    out.resync = { requestedAt: r.requestedAt as string, doneAt: r.doneAt as string };
  }
  return out;
}

const ACCESS_STEP = 'turn on Shortcuts (or Terminal, if you start the helper there), then run the helper’s shortcut again.';
const KEEP = 'Reminders and ticks from Reminders still work.';
/** What a paused gist means for reminders (1.28.0); also in Settings › Calendar and reminders. */
export const PAUSED =
  'Reminders already in Apple Reminders stay as they were, so some may still ring for tasks you’ve completed or changed since, and the Reminder field is hidden until it’s fixed.';

/** What each code means and what to do. A code this version doesn't know gets UNKNOWN. */
const NOTICES: Record<string, HelperNotice> = {
  'calendar-access': {
    line: 'Mac helper: no calendar access',
    text: `The helper on your Mac isn’t allowed to read your calendars, so events aren’t updated. ${KEEP} On the Mac, open System Settings › Privacy & Security › Calendars and ${ACCESS_STEP}`,
  },
  'calendar-read': {
    line: 'Mac helper can’t read Calendar',
    text: `The helper on your Mac couldn’t read Calendar, so events aren’t updated. ${KEEP} Open Calendar on the Mac to check it works, then restart the Mac. If it keeps happening, report it.`,
  },
  'reminders-access': {
    line: 'Mac helper: no Reminders access',
    text: `The helper on your Mac isn’t allowed to use Reminders, so your tasks’ reminders aren’t updated and ticks in Reminders don’t come back. On the Mac, open System Settings › Privacy & Security › Reminders and ${ACCESS_STEP}`,
  },
  'reminders-list': {
    line: 'Mac helper: Reminders list missing',
    text: 'The Reminders list the helper on your Mac uses was deleted or renamed, so your tasks’ reminders aren’t updated. On the Mac, run the helper’s setup again and choose a list.',
  },
  'reminders-read': {
    line: 'Mac helper can’t reach Reminders',
    text: 'The helper on your Mac couldn’t reach Reminders, so your tasks’ reminders aren’t updated. Open Reminders on the Mac to check it works, then restart the Mac. If it keeps happening, report it.',
  },
  'reminders-file': {
    line: 'Mac helper needs downloading again',
    text: 'A file is missing from the helper’s folder on your Mac, so your tasks’ reminders aren’t updated. Download the helper again, as in the Guide’s setup steps.',
  },
  passphrase: {
    line: 'Mac helper needs the new passphrase',
    text: `Your passphrase was changed, so the helper on your Mac has paused this gist: events, reminders and ticks aren’t updated. ${PAUSED} On the Mac, run the helper’s setup again with the new passphrase.`,
  },
  unexpected: {
    line: 'Mac helper hit an error',
    text: 'The helper on your Mac hit an unexpected error. It tries again at each reading. If this stays, on the Mac run its status command (see Check that it’s working) and report it.',
  },
};

const UNKNOWN: HelperNotice = {
  line: 'Mac helper reported a problem',
  text: 'The helper on your Mac reported a problem this version of My Tasks doesn’t know. Update My Tasks, then see Check that it’s working.',
};

/** The notice for a status that's too old. */
function quiet(checkedAt: string, now: Date): HelperNotice {
  const when = formatTimestamp(checkedAt, now);
  return {
    line: `Mac helper quiet since ${when}`,
    text: `The helper on your Mac hasn’t checked in since ${when}, so events, reminders and ticks may be out of date. The Mac may be asleep or off: wake it and wait a few minutes. If this stays, its GitHub token may have expired or the helper stopped: see Check that it’s working.`,
  };
}

/** A helper from before 1.28.0 (1.28.1). */
export const OUTDATED: HelperNotice = {
  line: 'Mac helper needs updating',
  text: 'The helper on your Mac is older than this version of My Tasks, so it can’t tell the app when something is wrong, and reminders miss fixes it needs (such as Resync Reminders). Update it on the Mac: copy its two files again, then run its shortcut. Running setup alone doesn’t update it, since it uses the files already on the Mac. Your settings are kept.',
  hash: 'update',
};

/**
 * What to tell the user about a status, most pressing first; empty when all
 * is well. With no status, `calendarAt` (when the gist's calendar events
 * were last written) says whether an old helper is still running.
 */
export function helperNotices(s: HelperStatus | null, now: Date, calendarAt: string | null = null): HelperNotice[] {
  if (!s) return calendarAt && now.getTime() - Date.parse(calendarAt) < OLD_HELPER_DAYS * 86_400_000 ? [OUTDATED] : [];
  const out: HelperNotice[] = [];
  if (now.getTime() - Date.parse(s.checkedAt) > STALE_HOURS * 3_600_000) out.push(quiet(s.checkedAt, now));
  for (const code of s.problems) {
    const n = NOTICES[code] ?? UNKNOWN;
    if (!out.includes(n)) out.push(n);
  }
  return out;
}

const state = writable<HelperStatus | null>(null);

/** This gist's helper status, as last read; null with none. */
export const helperStatus: Readable<HelperStatus | null> = { subscribe: state.subscribe };

/** The notices for it, kept up to date as time passes. */
export const helperNoticeList: Readable<HelperNotice[]> = derived([state, minuteClock, calendar], ([s, now, c]) =>
  helperNotices(s, now, c.updatedAt),
);

/** After a sync read the gist: its helper.json (null when it has none). */
export function receiveHelperStatus(file: string | null): void {
  state.set(readHelperStatus(file));
}
