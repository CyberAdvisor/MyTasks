/**
 * Resync Reminders (1.28.0): put Apple Reminders back in step with My Tasks.
 * Settings › Calendar and reminders writes resync.json to the gist, saying
 * when it was asked for, encrypted with the gist's key like the tasks. The
 * Mac helper reads it at its next reading, makes again the reminders deleted
 * or ticked in Reminders while their tasks are still open, sets every
 * reminder's title, date, time and repeat to what My Tasks says, and reports
 * the resync it did in helper.json (helperStatus.ts). Older app versions
 * ignore the file; a helper from before 1.28.0 writes no helper.json, so
 * Settings says to update it instead of offering the button.
 */
import { writable, type Readable } from 'svelte/store';
import { parseEnvelope, seal, unseal } from '../sync/crypto';
import type { DeviceConfig } from '../sync/device';
import { isTimestamp } from '../sync/validate';
import type { HelperStatus } from '../calendar/helperStatus';

/** The file in the gist, and its envelope's app (RESYNC_FILE and RESYNC_APP in helper/calendar_sync.py). */
export const RESYNC_FILE = 'resync.json';

/** The file's text for a resync asked for at `requestedAt`. */
export async function sealResync(config: Pick<DeviceConfig, 'key' | 'salt' | 'iterations'>, requestedAt: string): Promise<string> {
  const body = JSON.stringify({ format: 1, requestedAt });
  return JSON.stringify(await seal(config.key, config, body, requestedAt, 'mytasks-resync'));
}

/** When the gist's resync.json asked for a resync, checked field by field; null with none, or one that doesn't fit. */
export async function readResync(config: Pick<DeviceConfig, 'key' | 'salt' | 'iterations'>, file: string | null): Promise<string | null> {
  if (file === null) return null;
  const env = parseEnvelope(file, 'mytasks-resync');
  if (!env || env.kdf.salt !== config.salt || env.kdf.iterations !== config.iterations) return null;
  let o: unknown;
  try {
    o = JSON.parse(await unseal(config.key, env));
  } catch {
    return null;
  }
  const r = o as { format?: unknown; requestedAt?: unknown } | null;
  return r && typeof r === 'object' && r.format === 1 && isTimestamp(r.requestedAt) ? (r.requestedAt as string) : null;
}

const requested = writable<string | null>(null);

/** When this gist last asked for a resync, as of the last sync or the request; null when never. */
export const resyncRequested: Readable<string | null> = { subscribe: requested.subscribe };

/** After a sync read the gist: its resync.json. */
export async function receiveResync(config: DeviceConfig, file: string | null): Promise<void> {
  requested.set(await readResync(config, file));
}

/** Just asked for, here. */
export function resyncAsked(at: string): void {
  requested.set(at);
}

/** Where the last request stands: none, waiting for the Mac, or done (with when). */
export type ResyncState = { kind: 'none' } | { kind: 'waiting'; at: string } | { kind: 'done'; at: string };

export function resyncState(asked: string | null, status: HelperStatus | null): ResyncState {
  if (!asked) return { kind: 'none' };
  if (status?.resync?.requestedAt === asked) return { kind: 'done', at: status.resync.doneAt };
  return { kind: 'waiting', at: asked };
}
