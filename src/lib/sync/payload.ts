/**
 * The list as stored in the gist, and how two copies merge (FR-19.4).
 *
 * Pure functions, no storage access, so the rules are easy to unit-test.
 *
 * Merge rule: record by record, the copy with the later `modifiedAt` wins;
 * for tasks and projects, part by part (model/parts.ts, FR-19.10), so
 * changes to different parts on two devices are all kept.
 * Records are never removed; a deletion is a tombstone (`deletedAt`), which
 * merges like any other change and keeps only `id`, `deletedAt` and
 * `modifiedAt` (model/tombstone.ts). Settings that sync merge the same way, key
 * by key. Changes to different records on two devices are both kept once both
 * devices have synced.
 *
 * A `modifiedAt` later than now, from the gist or on this device (a clock
 * that ran ahead), counts as now. The corrected copy is pushed, and saved on
 * this device, so those edits don't win every merge until real time catches
 * up.
 */
import { canonical } from '../model/canonical';
import { nowIso } from '../model/ids';
import { allParts, mergeParts, partsOf, toSeconds } from '../model/parts';
import { toBase64 } from './crypto';
import { DEFAULT_SETTINGS } from '../model/settings';
import { keepsContent, tombstone } from '../model/tombstone';
import { ENTITY_NAMES, type BaseRecord, type EntityName, type SettingEntry } from '../model/types';
import type { SettingKey } from '../model/settings';
import { isValidRecord, isValidSetting } from './validate';

/** Entity tables that sync: every one (not the old, unused change log). */
export const SYNCED_TABLES = ENTITY_NAMES;

/**
 * Settings that sync (decided 2026-11-11). Theme stays per device, like the
 * sidebar's remembered collapsed state. Each has a rule in `validate.ts`
 * (SETTING_VALUES); tests/sync.test.ts checks the two lists match.
 */
export const SYNCED_SETTINGS: SettingKey[] = [
  'priorityLabels',
  'priorityColors',
  'autoP1',
  'defaultP2',
  'todayGrouping',
  'moveToCompleted',
  'sinkCompleted',
  'sinkChecked',
  'showCompletedInToday',
  'sequentialTags',
  'showCalendarEvents',
  'unscheduledLimit',
  'gistLabel',
  'restoredAt',
];

/** The decrypted contents of the gist; also the body of a backup file (backup.ts). */
export interface Payload {
  app: 'mytasks';
  /** Database schema version the records follow. */
  schema: number;
  tables: Record<EntityName, BaseRecord[]>;
  settings: SettingEntry[];
  /**
   * Set, in memory only, on a list that was upgraded from this older schema
   * when it was read (cycle.ts). The merge then pushes, so the gist is saved
   * at the current schema. Never written: the merged list is a new object.
   */
  upgradedFrom?: number;
}

/**
 * What a merge writes on this device: records and settings the remote copy
 * has newer, and this device's own copies whose future time was corrected.
 */
export interface RemoteChanges {
  tables: Partial<Record<EntityName, BaseRecord[]>>;
  settings: SettingEntry[];
  /**
   * For each row above (the same object), the `modifiedAt` this device had
   * when the merge read it (undefined when it had none). While the device
   * still has that time, the merge's choice stands; once it has changed (an
   * edit made during the sync), only a later time replaces it.
   */
  seen?: Map<object, string | undefined>;
}

/** The result of merging this device's copy with the gist's. */
interface MergeResult {
  /** What to write on this device. */
  toApply: RemoteChanges;
  /** The merged list, to write to the gist when `pushNeeded`. */
  merged: Payload;
  /** This device has something the gist lacks. */
  pushNeeded: boolean;
}

/**
 * Check a decrypted payload before anything is applied or pushed: its shape,
 * every record and setting field by field (sync/validate.ts), and no record
 * id or setting key twice.
 */
export function isPayload(x: unknown): x is Payload {
  const p = x as Partial<Payload> | null;
  if (!p || p.app !== 'mytasks' || !Number.isInteger(p.schema) || !p.tables || !Array.isArray(p.settings)) return false;
  for (const t of SYNCED_TABLES) {
    const rows = Object.hasOwn(p.tables, t) ? (p.tables as Record<string, unknown>)[t] : undefined;
    if (!Array.isArray(rows) || !rows.every((r) => isValidRecord(t, r)) || !unique(rows.map((r) => (r as BaseRecord).id))) return false;
  }
  return p.settings.every(isValidSetting) && unique(p.settings.map((s) => s.key));
}

/** Whether no value appears twice: one record per id, one entry per setting key. */
function unique(values: string[]): boolean {
  return new Set(values).size === values.length;
}

/** Whether `a` is a later edit than `b` (ISO timestamps compare as text). */
function later(a: string | undefined, b: string | undefined): boolean {
  return (a ?? '') > (b ?? '');
}

/** The same content, ignoring key order. */
function same(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b);
}

/**
 * Whether a deletion decides between `r` and `l`: true when `r` wins, false
 * when `l` wins, undefined when neither or both are deleted. Empty Trash and
 * Delete Immediately are final (FR-12.3), so a deletion wins over any change,
 * even a later one, except a record a restore brought back (FR-12.8): one
 * changed at or after `restoredAt` wins over a deletion from before it.
 */
function byDeletion<T extends { modifiedAt?: string; deletedAt?: string | null }>(
  r: T,
  l: T,
  restoredAt: string | null,
): boolean | undefined {
  if (!!r.deletedAt === !!l.deletedAt) return undefined;
  const [gone, kept] = r.deletedAt ? [r, l] : [l, r];
  const restored = !!restoredAt && !later(restoredAt, kept.modifiedAt) && later(restoredAt, gone.modifiedAt);
  return (gone === r) !== restored;
}

/**
 * Merge records keyed by `keyOf`. A deletion wins over a change (`byDeletion`);
 * otherwise the later `modifiedAt` wins. On a tie with different content the
 * remote copy wins, so every device settles on the same version. With
 * `combine` (tasks and projects, FR-19.10), the winner then takes each part
 * the other copy changed later; a record so combined is written on this
 * device and pushed. A local copy that won only by the deletion rule is
 * pushed too, so the gist gets the deletion (or the restored record).
 */
function mergeRows<T extends { modifiedAt?: string; deletedAt?: string | null }>(
  local: T[],
  remote: T[],
  keyOf: (r: T) => string,
  combine?: (winner: T, other: T) => T,
  restoredAt: string | null = null,
): { merged: T[]; fromRemote: T[]; localNewer: boolean } {
  const byKey = new Map(local.map((r) => [keyOf(r), r]));
  const fromRemote: T[] = [];
  let combined = false;
  let keptByDeletion = false;
  for (const r of remote) {
    const l = byKey.get(keyOf(r));
    const decided = l ? byDeletion(r, l, restoredAt) : undefined;
    if (decided === false && !later(l!.modifiedAt, r.modifiedAt)) keptByDeletion = true;
    const remoteWins =
      !l || (decided ?? (later(r.modifiedAt, l.modifiedAt) || (r.modifiedAt === l.modifiedAt && !same(r, l))));
    const winner = remoteWins ? r : l;
    const m = l && combine ? combine(winner, remoteWins ? l : r) : winner;
    if (m === l) continue;
    byKey.set(keyOf(r), m);
    fromRemote.push(m);
    if (m !== r) combined = true;
  }
  const remoteByKey = new Map(remote.map((r) => [keyOf(r), r]));
  const localNewer =
    combined ||
    keptByDeletion ||
    local.some((l) => {
      const r = remoteByKey.get(keyOf(l));
      return !r || (later(l.modifiedAt, r.modifiedAt) && byKey.get(keyOf(l)) === l);
    });
  return { merged: [...byKey.values()], fromRemote, localNewer };
}

/**
 * A copy of `rows` with every `modifiedAt` later than `now` set to `now`.
 * `clamped` tells whether any changed.
 */
function notAfter<T extends { modifiedAt?: string }>(rows: T[], now: string): { rows: T[]; clamped: boolean } {
  let clamped = false;
  const out = rows.map((r) => {
    if (!r.modifiedAt || r.modifiedAt <= now) return r;
    clamped = true;
    return { ...r, modifiedAt: now };
  });
  return { rows: out, clamped };
}

/** The result of merging one table, or the settings, keyed by `keyOf`. */
interface SideResult<T> {
  merged: T[];
  /** Rows to write on this device. */
  toApply: T[];
  pushNeeded: boolean;
}

/**
 * Merge one table (or the settings) after correcting future times on both
 * sides. Rows to write here are the gist's newer ones and this device's own
 * corrected winners, each recorded in `seen` with the time this device had.
 */
function mergeSide<T extends { modifiedAt?: string; deletedAt?: string | null }>(
  localRows: T[],
  remoteRows: T[],
  keyOf: (r: T) => string,
  now: string,
  seen: Map<object, string | undefined>,
  combine?: (winner: T, other: T) => T,
  restoredAt: string | null = null,
): SideResult<T> {
  const local = notAfter(localRows, now);
  const remote = notAfter(remoteRows, now);
  const m = mergeRows(local.rows, remote.rows, keyOf, combine, restoredAt);
  const before = new Map(localRows.map((r) => [keyOf(r), r.modifiedAt]));
  for (const r of m.fromRemote) seen.set(r, before.get(keyOf(r)));
  // This device's corrected copies that won: save the correction here too.
  const kept = new Set(m.merged);
  const corrected = local.rows.filter((r, i) => r !== localRows[i] && kept.has(r));
  for (const r of corrected) seen.set(r, before.get(keyOf(r)));
  return {
    merged: m.merged,
    toApply: [...m.fromRemote, ...corrected],
    pushNeeded: m.localNewer || local.clamped || remote.clamped,
  };
}

/**
 * Tombstones are kept this long, then dropped, on every device and in the
 * gist (design note "compacting tombstones"; 30 days, Michael, 2026-12-02).
 * A device that hasn't synced for AWAY_DAYS may still hold records deleted
 * elsewhere whose tombstones are gone, so it doesn't sync until it is replaced
 * with the gist (cycle.ts, `away`). AWAY_DAYS is shorter, as a margin for
 * device clocks.
 */
export const TOMBSTONE_DAYS = 30;
export const AWAY_DAYS = 25;
const DAY_MS = 86_400_000;

/** Whether `row` is a tombstone deleted more than TOMBSTONE_DAYS before `now`. */
export function isOldTombstone(row: BaseRecord, now: string): boolean {
  return !!row.deletedAt && Date.parse(now) - Date.parse(row.deletedAt) > TOMBSTONE_DAYS * DAY_MS;
}

/** Whether a device last synced at `lastSyncedAt` has been away too long to merge. */
export function isAway(lastSyncedAt: string | null | undefined, now: string): boolean {
  return !!lastSyncedAt && Date.parse(now) - Date.parse(lastSyncedAt) > AWAY_DAYS * DAY_MS;
}

/**
 * The time of the latest restore either side knows of (the synced setting
 * `restoredAt`, FR-12.8), no later than `now`; null when neither has one.
 */
function lastRestore(local: SettingEntry[], remote: SettingEntry[], now: string): string | null {
  const times = [...local, ...remote]
    .filter((s) => s.key === 'restoredAt' && typeof s.value === 'string')
    .map((s) => (later(s.value as string, now) ? now : (s.value as string)));
  return times.reduce<string | null>((a, b) => (a && !later(b, a) ? a : b), null);
}

/**
 * Merge this device's copy with the gist's. Deleted records on both sides
 * are reduced to tombstones first, and times later than `now`, on either
 * side, count as `now`. Every correction is pushed, so the gist itself is
 * cleaned, and this device's corrections are written back here too.
 */
export function mergePayloads(local: Payload, remote: Payload, now = nowIso()): MergeResult {
  const tables = {} as Record<EntityName, BaseRecord[]>;
  const seen = new Map<object, string | undefined>();
  const toApply: RemoteChanges = { tables: {}, settings: [], seen };
  const restoredAt = lastRestore(local.settings, remote.settings, now);
  let pushNeeded = false;
  for (const t of SYNCED_TABLES) {
    // Old tombstones go from both sides; when the gist had any, it is cleaned by a push.
    const mine = local.tables[t].filter((r) => !isOldTombstone(r, now));
    const theirs = remote.tables[t].filter((r) => !isOldTombstone(r, now));
    const parts = partsOf(t);
    const combine = parts ? (w: BaseRecord, o: BaseRecord) => mergeParts(parts, w, o, toSeconds(now)) : undefined;
    const m = mergeSide(mine.map(tombstone), theirs.map(tombstone), (r) => r.id, now, seen, combine, restoredAt);
    tables[t] = m.merged;
    if (m.toApply.length) toApply.tables[t] = m.toApply;
    pushNeeded ||= m.pushNeeded || remote.tables[t].some(keepsContent) || theirs.length < remote.tables[t].length;
  }
  const s = mergeSide(local.settings, remote.settings, (r) => r.key, now, seen);
  toApply.settings = s.toApply;
  pushNeeded ||= s.pushNeeded || remote.upgradedFrom !== undefined;
  return {
    toApply,
    merged: { app: 'mytasks', schema: Math.max(local.schema, remote.schema), tables, settings: s.merged },
    pushNeeded,
  };
}

/**
 * The list a restore writes (FR-12.8): the backup's records and synced
 * settings, each stamped as changed `now`, so they win every merge with a
 * copy made before the restore; a tombstone, also stamped `now`, for every
 * id in `known` (this device and the gist) the backup doesn't have; and the
 * default for every synced setting the backup doesn't have. The gist and
 * every device then match the backup at their next sync.
 */
export function replacement(backup: Payload, known: Partial<Record<EntityName, string[]>>, now: string): Payload {
  const tables = {} as Record<EntityName, BaseRecord[]>;
  for (const t of SYNCED_TABLES) {
    // Every part of a restored task or project is stamped now too, so no part of an older copy wins (FR-19.10).
    const parts = partsOf(t);
    const rows = backup.tables[t].map((r) => {
      const row = { ...tombstone(r), modifiedAt: now };
      return parts && !row.deletedAt ? { ...row, ft: allParts(parts, now) } : row;
    });
    const inBackup = new Set(rows.map((r) => r.id));
    const gone = [...new Set(known[t] ?? [])].filter((id) => !inBackup.has(id));
    tables[t] = [...rows, ...gone.map((id) => ({ id, deletedAt: now, modifiedAt: now }) as BaseRecord)];
  }
  const fromBackup = new Map(backup.settings.map((s) => [s.key, s]));
  // The restore's own time is kept as restoredAt, so records it brings back win over older deletions.
  const value = (key: SettingKey) => (key === 'restoredAt' ? now : (fromBackup.get(key)?.value ?? DEFAULT_SETTINGS[key]));
  const settings = SYNCED_SETTINGS.map((key) => ({ key, value: value(key), modifiedAt: now }));
  return { app: 'mytasks', schema: backup.schema, tables, settings };
}

/**
 * A fingerprint of a list: a SHA-256 hash of its schema and every record's
 * and synced setting's id and `modifiedAt`, in any order. Every change to a
 * record or setting sets its `modifiedAt`, so a different fingerprint means
 * something changed. Used to tell whether this device changed anything
 * since its last sync (cycle.ts).
 */
export async function stampOf(list: Payload): Promise<string> {
  const parts: string[] = [];
  for (const t of SYNCED_TABLES) for (const r of list.tables[t]) parts.push(`${t}\t${r.id}\t${r.modifiedAt ?? ''}`);
  for (const s of list.settings) parts.push(`setting\t${s.key}\t${s.modifiedAt ?? ''}`);
  parts.sort();
  const text = `schema\t${list.schema}\n${parts.join('\n')}`;
  return toBase64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}

/** Whether any record or setting in a list has a `modifiedAt` later than `now`. */
export function hasFuture(list: Payload, now: string): boolean {
  const late = (r: { modifiedAt?: string }) => (r.modifiedAt ?? '') > now;
  return SYNCED_TABLES.some((t) => list.tables[t].some(late)) || list.settings.some(late);
}

/** A list's record ids, by table. */
export function idsOf(list: Payload): Record<EntityName, string[]> {
  return Object.fromEntries(SYNCED_TABLES.map((t) => [t, list.tables[t].map((r) => r.id)])) as Record<EntityName, string[]>;
}
