/**
 * GitHub Gist client (FR-19). Plain `fetch` against api.github.com, with the
 * user's personal access token; no library and no server.
 *
 * Every failure becomes a GistError with a code the UI turns into words:
 * - `token`: the token was rejected (bad, expired or revoked)
 * - `scope`: the token works but lacks the `gist` scope
 * - `offline`: no answer (no network, GitHub unreachable, or no answer
 *   within REQUEST_TIMEOUT_MS)
 * - `ratelimit`: GitHub is limiting requests until `retryAt`
 * - `notfound`: the gist no longer exists
 * - `server`: any other error from GitHub, including a raw-file address
 *   that is not on gist.githubusercontent.com
 */

import { MAX_FILE_CHARS } from './crypto';

const API = 'https://api.github.com';

/** The only place the full text of a long gist file is fetched from. */
const RAW_ORIGIN = 'https://gist.githubusercontent.com';

/** How long a request, its answer included, may take before it counts as offline. */
export const REQUEST_TIMEOUT_MS = 30_000;

/** The one file in the My Tasks gist. */
const GIST_FILE = 'mytasks.json';

/** The start of every My Tasks gist's description. */
const GIST_DESCRIPTION = 'My Tasks';

/**
 * A gist's description on GitHub: "My Tasks · <name>", or "My Tasks" while
 * it has no name (Default). Plain text, so the calendar helper can name the
 * gist before its passphrase is entered (FR-19.14, FR-21.8).
 */
export function gistDescription(name: string | null): string {
  return name ? `${GIST_DESCRIPTION} · ${name}` : GIST_DESCRIPTION;
}

/**
 * A gist's name as its description shows it (FR-19.2): what follows
 * "My Tasks · ", or null for plain "My Tasks" or anything else. Readable
 * before the passphrase, so Setup and Add Gist… can list gists by name.
 */
export function nameFromDescription(description: string | null | undefined): string | null {
  const prefix = `${GIST_DESCRIPTION} · `;
  const name = description?.startsWith(prefix) ? description.slice(prefix.length).trim() : '';
  return name || null;
}

/** What one write puts in a gist: the sealed mytasks.json and the gist's description. */
export interface GistWrite {
  content: string;
  description: string;
}

export type GistErrorCode = 'token' | 'scope' | 'offline' | 'ratelimit' | 'notfound' | 'server';

export class GistError extends Error {
  constructor(
    readonly code: GistErrorCode,
    /** For `ratelimit`: when requests may start again. */
    readonly retryAt: Date | null = null,
  ) {
    super(`GitHub request failed: ${code}`);
  }
}

/** A My Tasks gist found in the user's account. */
interface GistRef {
  id: string;
  /** When GitHub last saw it change. */
  updatedAt: string;
  /** Its description, which carries its name (gistDescription). */
  description: string | null;
}

/** GitHub's reason for a secondary rate limit, which can come as a plain 403 (1.28.0). */
const RATE_LIMIT_TEXT = /rate limit|abuse/i;

/**
 * Turn an unsuccessful response into a GistError. A rate limit carries when
 * it ends: GitHub's reset time, or else its Retry-After seconds. A 403
 * without the rate-limit headers is read for GitHub's reason: a secondary
 * rate limit can come that way, and calling it a bad token would stop sync
 * and send the user to replace a token that works (1.28.0).
 */
async function errorFor(res: Response): Promise<GistError> {
  const remaining = res.headers.get('x-ratelimit-remaining');
  const retryAfter = res.headers.get('retry-after');
  const limited = remaining === '0' || retryAfter !== null || res.status === 429
    || (res.status === 403 && RATE_LIMIT_TEXT.test(await res.text().catch(() => '')));
  if ((res.status === 403 || res.status === 429) && limited) {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    const after = Number(retryAfter);
    if (reset) return new GistError('ratelimit', new Date(reset * 1000));
    if (after) return new GistError('ratelimit', new Date(Date.now() + after * 1000));
    return new GistError('ratelimit');
  }
  if (res.status === 401 || res.status === 403) return new GistError('token');
  if (res.status === 404) return new GistError('notfound');
  return new GistError('server');
}

/**
 * Fetch `url` and read its answer with `read`, all within REQUEST_TIMEOUT_MS.
 * No answer in time, or no network, is `offline`; an unsuccessful answer
 * becomes its GistError, and one that can't be read as JSON is `server`.
 */
async function timedFetch<T>(url: string, init: RequestInit, read: (res: Response) => Promise<T>): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await fetch(url, { ...init, signal: abort.signal });
    } catch {
      throw new GistError('offline');
    }
    if (!res.ok) throw await errorFor(res);
    try {
      return await read(res);
    } catch (e) {
      // Cut off while reading: offline. An answer that isn't JSON: GitHub's fault, not this device's.
      if (abort.signal.aborted || e instanceof TypeError) throw new GistError('offline');
      if (e instanceof SyntaxError) throw new GistError('server');
      throw e;
    }
  } finally {
    clearTimeout(timer);
  }
}

/** One API request, its successful answer read with `read`. */
function request<T>(method: string, path: string, token: string, read: (res: Response) => Promise<T>, body?: unknown): Promise<T> {
  return timedFetch(
    API + path,
    {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    },
    read,
  );
}

/** Read an answer as JSON. */
const json = <T>(res: Response) => res.json() as Promise<T>;

/** True when `url` is a gist raw-file address on RAW_ORIGIN. */
export function isRawUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    return new URL(url).origin === RAW_ORIGIN;
  } catch {
    return false;
  }
}

/**
 * Check a token: it must be accepted, and a classic token must carry the
 * `gist` scope. (Fine-grained tokens report no scopes; GitHub refuses their
 * gist requests later with `token` if they lack access.) Resolves to the
 * GitHub account the token belongs to.
 */
export async function checkToken(token: string): Promise<string> {
  const user = await request('GET', '/user', token, async (res) => ({
    scopes: res.headers.get('x-oauth-scopes'),
    login: ((await res.json()) as { login?: unknown }).login,
  }));
  if (user.scopes !== null && !user.scopes.split(',').map((s) => s.trim()).includes('gist')) throw new GistError('scope');
  if (typeof user.login !== 'string') throw new GistError('server');
  return user.login;
}

/**
 * The GitHub account that owns a gist, as `token` sees it, or null when the
 * token can't reach the gist (GitHub answers not found).
 */
export async function gistOwner(token: string, id: string): Promise<string | null> {
  try {
    const gist = await request('GET', `/gists/${id}`, token, json<{ owner?: { login?: unknown } }>);
    if (typeof gist.owner?.login !== 'string') throw new GistError('server');
    return gist.owner.login;
  } catch (e) {
    if (e instanceof GistError && e.code === 'notfound') return null;
    throw e;
  }
}

/** Every gist in the account that holds the My Tasks file, newest first. */
export async function findGists(token: string): Promise<GistRef[]> {
  const found: GistRef[] = [];
  for (let page = 1; ; page++) {
    const list = await request('GET', `/gists?per_page=100&page=${page}`, token, json<{ id: string; updated_at: string; description?: string | null; files: Record<string, unknown> }[]>);
    for (const g of list) if (g.files?.[GIST_FILE]) found.push({ id: g.id, updatedAt: g.updated_at, description: g.description ?? null });
    if (list.length < 100) break;
  }
  return found.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

/** The daily notes (FR-24.1), written by the app beside the tasks. */
export const NOTES_FILE = 'notes.json';

/**
 * The calendar helper's files in the same gist, written only by the Mac
 * helper: events (FR-21.2), ticks (FR-21.11) and how it's doing (1.28.0,
 * calendar/helperStatus.ts). An inbox.json left by a
 * helper from before 1.27.0, when it took in tasks added with Siri, is
 * ignored.
 */
const CALENDAR_FILE = 'calendar.json';
const TICKS_FILE = 'ticks.json';
const HELPER_FILE = 'helper.json';

/** The note a passphrase change leaves for the other devices (passphraseChange.ts, CHANGE_FILE). */
const CHANGE_FILE = 'passphrase.json';

/** A request for Resync Reminders, for the Mac helper (reminders/resync.ts, RESYNC_FILE). */
const RESYNC_FILE = 'resync.json';

/** A gist file as the API describes it. */
interface GistFile {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
  size?: number;
}

/** The files the app reads from its gist; null when the gist lacks one. */
export interface GistFiles {
  tasks: string | null;
  notes: string | null;
  calendar: string | null;
  ticks: string | null;
  helper: string | null;
  change: string | null;
  resync: string | null;
}

/**
 * A file's full text. GitHub cuts long files short in the API answer; then
 * the full file is fetched from its raw address, which must be on
 * gist.githubusercontent.com. A file larger than MAX_FILE_CHARS is not
 * fetched: its cut-short text is returned, which then fails the envelope
 * check (crypto.ts) as not valid.
 */
async function fullText(file: GistFile | undefined): Promise<string | null> {
  if (!file) return null;
  if (!file.truncated && typeof file.content === 'string') return file.content;
  if ((file.size ?? 0) > MAX_FILE_CHARS) return file.content ?? '';
  if (!isRawUrl(file.raw_url)) throw new GistError('server');
  return timedFetch(file.raw_url, { cache: 'no-store' }, readCapped);
}

/**
 * A raw file's text, read no further than just past MAX_FILE_CHARS: GitHub's
 * stated size isn't trusted, so a larger answer is cut off there and then
 * fails the envelope check as too large, without being held whole in memory.
 */
async function readCapped(res: Response): Promise<string> {
  if (!res.body) return res.text();
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    text += decoder.decode(value, { stream: true });
    if (text.length > MAX_FILE_CHARS) {
      await reader.cancel();
      return text;
    }
  }
}

/**
 * The My Tasks file, the daily notes and the helper's calendar, ticks and
 * status files in a gist, from one request (the other files cost no extra request unless
 * they're long).
 */
export async function readGistFiles(token: string, id: string): Promise<GistFiles> {
  const gist = await request('GET', `/gists/${id}`, token, json<{ files?: Record<string, GistFile | undefined> }>);
  const tasks = await fullText(gist.files?.[GIST_FILE]);
  // Only read the other files when the tasks file is there: no tasks file is a sync error anyway.
  if (tasks === null) return { tasks, notes: null, calendar: null, ticks: null, helper: null, change: null, resync: null };
  return {
    tasks,
    notes: await fullText(gist.files?.[NOTES_FILE]),
    calendar: await fullText(gist.files?.[CALENDAR_FILE]),
    ticks: await fullText(gist.files?.[TICKS_FILE]),
    helper: await fullText(gist.files?.[HELPER_FILE]),
    change: await fullText(gist.files?.[CHANGE_FILE]),
    resync: await fullText(gist.files?.[RESYNC_FILE]),
  };
}

/** The My Tasks file in a gist, or null when the gist no longer has it. */
export async function readGist(token: string, id: string): Promise<string | null> {
  const gist = await request('GET', `/gists/${id}`, token, json<{ files?: Record<string, GistFile | undefined> }>);
  return fullText(gist.files?.[GIST_FILE]);
}

/** Create the secret My Tasks gist holding `write`. Resolves to its id. */
export async function createGist(token: string, write: GistWrite): Promise<string> {
  const created = await request('POST', '/gists', token, json<{ id: string }>, {
    description: write.description,
    public: false,
    files: { [GIST_FILE]: { content: write.content } },
  });
  return created.id;
}

/** Write the request for Resync Reminders (reminders/resync.ts); the description and other files are left as they are. */
export async function writeResync(token: string, id: string, content: string): Promise<void> {
  await request('PATCH', `/gists/${id}`, token, async () => undefined, { files: { [RESYNC_FILE]: { content } } });
}

/** Replace the daily notes file (FR-24.1) in an existing gist; the description and other files are left as they are. */
export async function writeNotes(token: string, id: string, content: string): Promise<void> {
  await request('PATCH', `/gists/${id}`, token, async () => undefined, { files: { [NOTES_FILE]: { content } } });
}

/**
 * Replace the My Tasks file in an existing gist, and its description, with
 * the `also` files (by name) in the same request, so they change together;
 * other files are left as they are.
 */
export async function writeGist(token: string, id: string, write: GistWrite, also: Record<string, string> = {}): Promise<void> {
  const files: Record<string, { content: string }> = { [GIST_FILE]: { content: write.content } };
  for (const [name, content] of Object.entries(also)) files[name] = { content };
  await request('PATCH', `/gists/${id}`, token, async () => undefined, { description: write.description, files });
}
