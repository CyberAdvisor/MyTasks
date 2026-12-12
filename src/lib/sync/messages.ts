/**
 * Sync messages in plain words (FR-19.3, FR-19.8): the one-line status in
 * the sidebar, and the full explanation in Settings and the dialogs.
 */
import { LOCALE, formatTimestamp, formatShort, toLocalDate } from '../model/dates';
import { MAX_FILE_CHARS, MIN_PASSPHRASE } from './crypto';
import { failureKind } from '../db/failures';
import { NotesNotRestored, SyncError } from './cycle';
import { GistError } from './github';
import type { DeviceKind, PassphraseChange } from './passphraseChange';
import { AWAY_DAYS } from './payload';
import type { SyncCode, SyncStatus } from './sync.svelte';

/**
 * How to get a newer version (1.28.0): a reload alone doesn't, as the new
 * version takes over only through Restart or once every window is closed.
 */
export const UPDATE_STEP =
  'Click Restart on the Update available banner when it shows, or close My Tasks completely and open it again (on an iPhone or iPad, swipe it away in the app switcher).';

/** Shown under a new passphrase field (Setup and Change Passphrase). */
export const PASSPHRASE_TIP = `Use at least ${MIN_PASSPHRASE} characters. Use four or more random words, or let a password manager make one.`;

/** A clock time such as 2:41 PM. */
export function clock(d: Date): string {
  return d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' });
}

/** "today at 2:41 PM", or a date and time for older syncs, mid-sentence. */
export function whenSynced(iso: string, now = new Date()): string {
  return formatTimestamp(iso, now).replace(/^(Today|Yesterday)/, (w) => w.toLowerCase());
}

/** Where a passphrase was changed, mid-sentence (passphraseChange.ts). */
const CHANGED_ON: Record<DeviceKind, string> = {
  mac: 'on a Mac',
  iphone: 'on an iPhone',
  ipad: 'on an iPad',
  windows: 'on a Windows computer',
  android: 'on an Android device',
  linux: 'on a Linux computer',
};

/**
 * "The passphrase was changed on an iPhone, today at 3:42 PM." from the
 * gist's note, or "…on another device." without one (1.28.0).
 */
export function changedText(change: PassphraseChange | null, now = new Date()): string {
  if (!change) return 'The passphrase was changed on another device.';
  return `The passphrase was changed ${change.device ? CHANGED_ON[change.device] : 'on another device'}, ${whenSynced(change.changedAt, now)}.`;
}

/** The full explanation of a sync problem; for `passphrase`, `change` says when and where. */
export function problemText(code: SyncCode, retryAt: Date | null = null, change: PassphraseChange | null = null): string {
  switch (code) {
    case 'token':
    case 'scope':
      return 'Token not valid, or it is missing the gist scope.';
    case 'offline':
      return 'Couldn’t reach GitHub. Check your connection and try again.';
    case 'ratelimit':
      return retryAt
        ? `GitHub is limiting requests. Try again after ${clock(retryAt)}.`
        : 'GitHub is limiting requests. Try again in a few minutes.';
    case 'server':
      return 'GitHub returned an error, so this sync didn’t finish. Nothing was lost: changes stay on this device. My Tasks tries again in a minute, or use Sync Now. If it keeps happening, GitHub may be having problems: try again later.';
    case 'notfound':
      return 'Your My Tasks gist was not found. It may have been deleted on GitHub. Recreate Gist makes it again from the tasks on this device; if another device already made it again, this device joins that one instead, so they keep syncing together.';
    case 'malformed':
      return 'The tasks file in your gist can’t be read: it may have been edited on GitHub, or damaged. It was not applied, and the tasks on this device are unchanged. If the tasks on this device are right, save a backup, then use Replace Gist With This Device. Your other devices then sync with it.';
    case 'passphrase':
      return `${changedText(change)} Enter the new passphrase to keep syncing.`;
    case 'wrong-passphrase':
      return 'Wrong passphrase.';
    case 'newer':
      return `Your tasks were saved by a newer version of My Tasks, so this one must update first. ${UPDATE_STEP}`;
    case 'invalid':
      return 'The tasks on this device failed their check, so they were not uploaded. Your gist is unchanged. Save a backup to keep them, then use Replace With Gist to take the tasks from your gist. Then open Something went wrong at the bottom of the sidebar and use Report it.';
    case 'toolarge':
      return `Your tasks are too large to upload: the encrypted file would be over ${MAX_MB} MB. Your gist is unchanged, and your changes are still on this device.`;
    case 'otheraccount':
      return 'This token belongs to a different GitHub account from the one that owns your gist. Use a token from the account that owns it.';
    case 'away':
      return `This device hasn’t synced for over ${AWAY_DAYS} days. Tasks deleted on your other devices since then could come back if it synced now, so it waits. If you changed anything here while it was away, save a backup first. Then replace this device’s tasks with the ones in your gist.`;
    case 'storagefull':
      return 'This device has no room left, so the sync couldn’t save what it brought from your gist. Your gist is unaffected. Free up space on this device, then use Sync Now.';
    case 'device':
      return 'The sync failed on this device, not in your gist or at GitHub. Reload My Tasks and use Sync Now. If it keeps happening, open Something went wrong at the bottom of the sidebar and use Report it.';
    case 'unreachable':
      return 'This token can’t reach your My Tasks gist. Use a token from the GitHub account that owns it. If the gist was deleted, disconnect this device in Settings › Sync and gists and set it up again.';
  }
}

/** The explanation for an error thrown by a sync action. */
export function errorText(e: unknown): string {
  if (e instanceof GistError) return problemText(e.code, e.retryAt);
  if (e instanceof SyncError) return problemText(e.code, null, e.change);
  console.error(e);
  return 'Something went wrong. Try again.';
}

/** The sidebar's line when the daily notes don't sync though the tasks do (1.28.0); null when they do. */
export function notesLine(problem: 'unreadable' | 'toolarge' | null): string | null {
  if (problem === 'unreadable') return 'Daily notes not syncing';
  if (problem === 'toolarge') return 'Daily notes too large to sync';
  return null;
}

/** What to do about it, in Settings › Your data. */
export function notesProblemText(problem: 'unreadable' | 'toolarge'): string {
  if (problem === 'toolarge') {
    return `The daily notes are over ${MAX_MB} MB, so changes to them aren’t synced; your tasks still are. Use Archive Notes… below to save old notes to a file and remove them, or shorten some notes.`;
  }
  return 'The daily notes in your gist can’t be read here, so notes aren’t synced; your tasks still are. Your notes on this device are kept, and the gist’s aren’t written over. Reload My Tasks: a newer version may be waiting that reads them. If this stays, open Something went wrong at the bottom of the sidebar and use Report it.';
}

/** The gist file limit in MB, for messages. */
const MAX_MB = MAX_FILE_CHARS / (1024 * 1024);

/**
 * Why Restore from Backup failed, and what to do (1.28.0). Every cause
 * but one changed nothing; NotesNotRestored left the tasks restored here.
 */
export function restoreErrorText(e: unknown): string {
  if (e instanceof NotesNotRestored) {
    const step = failureKind(e.reason) === 'storageFull'
      ? 'This device has no room left: free up space, then restore again.'
      : 'Reload My Tasks and restore again.';
    return `Your tasks were restored on this device, and reach your gist at the next sync, but the backup’s daily notes couldn’t be saved here. ${step}`;
  }
  const code = e instanceof GistError || e instanceof SyncError ? e.code : null;
  if (code === 'toolarge') {
    return `This backup is too large to restore: its tasks or daily notes would be over ${MAX_MB} MB in your gist. Nothing was changed.`;
  }
  if (code === 'passphrase') {
    return `${changedText((e as SyncError).change)} Enter the new passphrase in Settings › Sync and gists, then restore again. Nothing was changed.`;
  }
  if (code === null && failureKind(e) === 'storageFull') {
    return 'This device has no room left to restore the backup. Nothing was changed. Free up space, then restore again.';
  }
  return `Nothing was changed. ${errorText(e)}`;
}

/** The sidebar's sync line (FR-19.8): Syncing… while a sync runs, otherwise the last sync. */
export function syncedLine(status: SyncStatus, lastSyncedAt: string | null): string {
  if (status === 'syncing') return 'Syncing…';
  return lastSyncedAt ? `Synced ${clock(new Date(lastSyncedAt))}` : 'Not synced yet';
}

/**
 * The message above the sync line: being offline, or the problem; null when
 * there is none. Offline, it counts the changes waiting to sync (FR-19.13).
 */
export function syncMessage(status: SyncStatus, problem: SyncCode | null, lastSyncedAt: string | null = null, waiting = 0): string | null {
  switch (status) {
    case 'offline':
      if (waiting) return `Offline · ${waiting} ${waiting === 1 ? 'change' : 'changes'} not synced`;
      return 'Offline — changes saved on this device';
    case 'error':
      if (problem === 'passphrase') return 'Passphrase changed';
      if (problem === 'ratelimit') return 'GitHub busy — will retry';
      if (problem === 'token' || problem === 'scope') return 'Sync error — token rejected';
      if (problem === 'notfound') return 'Sync error — gist not found';
      if (problem === 'newer') return 'Update needed — restart My Tasks';
      if (problem === 'toolarge') return 'Sync error — too large';
      if (problem === 'server') return 'GitHub error — will retry';
      if (problem === 'malformed') return 'Sync error — gist file unreadable';
      if (problem === 'invalid') return 'Sync error — check failed';
      if (problem === 'storagefull') return 'Sync error — storage full';
      if (problem === 'device') return 'Sync error — on this device';
      if (problem === 'away') return lastSyncedAt ? `Not synced since ${formatShort(toLocalDate(new Date(lastSyncedAt)))}` : 'Not synced for months';
      return 'Sync error';
    default:
      return null;
  }
}
