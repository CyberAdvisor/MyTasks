/**
 * The note a passphrase change leaves for the other devices (1.28.0):
 * passphrase.json in the gist, saying when the passphrase was changed and on
 * what kind of device. It is encrypted with the OLD passphrase's key, so only
 * a device that still holds that key (one that hasn't had the new passphrase
 * yet) can read it; anyone with just the gist's address sees nothing. It is
 * written in the same request as the tasks under the new key, and stays until
 * the next change replaces it.
 */
import { parseEnvelope, seal, unseal } from './crypto';
import type { DeviceConfig } from './device';
import { isTimestamp } from './validate';

/** The note's file name in the gist. */
export const CHANGE_FILE = 'passphrase.json';

/** The kinds of device a note can name; anything else is "another device". */
export const DEVICE_KINDS = ['mac', 'iphone', 'ipad', 'windows', 'android', 'linux'] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

/** What the note says. */
export interface PassphraseChange {
  changedAt: string;
  device: DeviceKind | null;
}

/** This device's kind, from its browser; null when it can't be told. */
export function deviceKind(ua: string = navigator.userAgent, touchPoints: number = navigator.maxTouchPoints ?? 0): DeviceKind | null {
  if (/iPhone|iPod/.test(ua)) return 'iphone';
  // iPadOS reports a Mac user agent; only the touch screen gives it away.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ipad';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
  if (/Windows/.test(ua)) return 'windows';
  if (/CrOS/.test(ua)) return null;
  if (/Linux/.test(ua)) return 'linux';
  return null;
}

/** The note, encrypted with the old key (`old`), as the file's text. */
export async function sealChange(old: Pick<DeviceConfig, 'key' | 'salt' | 'iterations'>, change: PassphraseChange): Promise<string> {
  const body = JSON.stringify({ format: 1, changedAt: change.changedAt, device: change.device });
  return JSON.stringify(await seal(old.key, old, body, change.changedAt, 'mytasks-change'));
}

/**
 * The note in `file`, read with this device's key, checked field by field;
 * null when there is none, it was written under another key, or it fails a
 * check. Never throws: the note only adds detail to a message.
 */
export async function readChange(config: Pick<DeviceConfig, 'key' | 'salt' | 'iterations'>, file: string | null): Promise<PassphraseChange | null> {
  if (file === null) return null;
  const env = parseEnvelope(file, 'mytasks-change');
  if (!env || env.kdf.salt !== config.salt || env.kdf.iterations !== config.iterations) return null;
  let x: unknown;
  try {
    x = JSON.parse(await unseal(config.key, env));
  } catch {
    return null;
  }
  const o = x as { format?: unknown; changedAt?: unknown; device?: unknown } | null;
  if (!o || typeof o !== 'object' || o.format !== 1) return null;
  if (!isTimestamp(o.changedAt)) return null;
  if (o.device !== null && !DEVICE_KINDS.includes(o.device as DeviceKind)) return null;
  return { changedAt: o.changedAt as string, device: o.device as DeviceKind | null };
}
