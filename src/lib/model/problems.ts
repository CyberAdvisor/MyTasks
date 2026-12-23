/**
 * Problems on this device (Milestone 34, FR-25.2): failures of the return
 * check's two jobs and unexpected errors, kept in a short log on this device
 * only (never synced, never sent anywhere by the app). The sidebar shows the
 * latest as a red line until its job next succeeds or it's dismissed; the
 * user can copy the details or open a GitHub issue prefilled with them, which
 * they read and submit themselves.
 *
 * These are the pure parts: reading and checking the stored log, adding to
 * it, and the text for Copy details and Report it.
 */

/** How many problems the log keeps, newest first. */
export const PROBLEMS_KEPT = 20;
/** The same problem again within this time isn't logged again (a failure on every return, an error in a loop). */
export const REPEAT_MS = 60_000;
/** The most of an error's message kept. */
export const MESSAGE_CHARS = 500;
/** The most lines of an error's stack kept, for Report it and Copy details. */
export const STACK_LINES = 8;
/** Where a new issue is opened by Report it. */
export const ISSUES_URL = 'https://github.com/CyberAdvisor/MyTasks/issues/new';
/** The most characters of a prefilled issue's body, to keep the address within browsers' limits. */
export const REPORT_CHARS = 4000;

/** What failed: the return check's rules (FR-3.5), its move of completed items (FR-12.2), or anything else unexpected. */
export type ProblemSource = 'rules' | 'completed' | 'error';

/** One logged problem. */
export interface Problem {
  /** When, in milliseconds since 1970. */
  at: number;
  /** The app's version and commit at the time, as the stamp shows it. */
  version: string;
  where: ProblemSource;
  /** The error's name and message, such as "TypeError: undefined is not an object". */
  message: string;
  /** The top of the error's stack, which names only the app's own code; empty when it had none. */
  stack: string;
}

/** What each source is called in the dialog and in Settings. */
export const SOURCE_NAMES: Record<ProblemSource, string> = {
  rules: 'The daily check: priorities and repeats',
  completed: 'The daily check: moving completed items',
  error: 'An unexpected error',
};

/** The sidebar line and the dialog's title for a problem. */
export function problemTitle(where: ProblemSource): string {
  return where === 'error' ? 'Something went wrong' : 'The daily check failed';
}

/** An error's message and the top of its stack, from whatever was thrown. */
export function describeError(e: unknown): { message: string; stack: string } {
  if (e instanceof Error || e instanceof DOMException) {
    // The first line only: a database error repeats its cause on the lines after.
    const first = e.message.split('\n')[0].trim();
    const text = first ? `${e.name}: ${first}` : e.name;
    const stack = 'stack' in e && typeof e.stack === 'string' ? e.stack : '';
    return { message: cut(text, MESSAGE_CHARS), stack: topOfStack(stack, text) };
  }
  return { message: cut(typeof e === 'string' ? e : safeString(e), MESSAGE_CHARS), stack: '' };
}

/** The first `STACK_LINES` lines of a stack, without a first line that only repeats the message (Chrome's form). */
function topOfStack(stack: string, message: string): string {
  const lines = stack
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines[0] === message) lines.shift();
  return lines.slice(0, STACK_LINES).join('\n');
}

function safeString(v: unknown): string {
  try {
    return String(v);
  } catch {
    return 'Unknown error';
  }
}

function cut(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

/**
 * An error that only says the device is offline or a request didn't get
 * through: the sync line already shows that, so it isn't a problem to log.
 */
export function isNetworkError(e: unknown): boolean {
  if (!(e instanceof TypeError)) return false;
  return /failed to fetch|load failed|networkerror|network connection was lost/i.test(e.message);
}

/**
 * Errors that mean nothing went wrong in the app: a layout loop Chrome
 * reports, and an error in a script that isn't the app's, such as a browser
 * extension's. For that one the browser hides everything but "Script error."
 * and gives no error; the app's own scripts are all from its own site, so
 * their errors always come with the error itself.
 */
export function isHarmless(message: string, error?: unknown): boolean {
  if (/^ResizeObserver loop/i.test(message)) return true;
  return !error && /^Script error\.?$/i.test(message);
}

/**
 * The log with `p` added first, unless the newest entry is the same problem
 * (same source, message and version) less than `REPEAT_MS` earlier; at most
 * `PROBLEMS_KEPT` kept.
 */
export function addProblem(log: readonly Problem[], p: Problem): Problem[] {
  // Any entry within REPEAT_MS, not just the newest: another problem can come between two repeats.
  const same = (q: Problem) => q.where === p.where && q.message === p.message && q.version === p.version && p.at - q.at < REPEAT_MS;
  if (log.some(same)) return [...log];
  return [p, ...log].slice(0, PROBLEMS_KEPT);
}

/** The stored log, checked field by field; anything that doesn't fit is left out. */
export function readProblems(raw: string | null): Problem[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: Problem[] = [];
  for (const v of data) {
    if (typeof v !== 'object' || v === null) continue;
    const o = v as Record<string, unknown>;
    if (typeof o.at !== 'number' || !Number.isFinite(o.at)) continue;
    if (o.where !== 'rules' && o.where !== 'completed' && o.where !== 'error') continue;
    if (typeof o.version !== 'string' || typeof o.message !== 'string' || typeof o.stack !== 'string') continue;
    out.push({ at: o.at, version: cut(o.version, 100), where: o.where, message: cut(o.message, MESSAGE_CHARS), stack: o.stack.split('\n').slice(0, STACK_LINES).join('\n') });
    if (out.length === PROBLEMS_KEPT) break;
  }
  return out;
}

/** A problem's time as shown, such as "Dec 5, 2026, 8:40 AM". */
export function problemTime(at: number): string {
  return new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** One problem as text, for Copy details, Copy All and the issue's body. */
export function problemText(p: Problem): string {
  const lines = [`What failed: ${SOURCE_NAMES[p.where]}`, `When: ${problemTime(p.at)}`, `Version: ${p.version}`, `Error: ${p.message}`];
  if (p.stack) lines.push('Where in the code:', p.stack);
  return lines.join('\n');
}

/** Every problem in the log as text, newest first, for Copy All. */
export function logText(log: readonly Problem[]): string {
  return log.map(problemText).join('\n\n');
}

/**
 * The address of a new GitHub issue for `p`: its title the problem's title
 * and message, its body the details above and the browser, nothing from the
 * user's tasks. GitHub opens it as a draft the user reads and submits.
 */
export function reportUrl(p: Problem, browser: string): string {
  const title = cut(`${problemTitle(p.where)}: ${p.message}`, 120);
  const body = cut(
    [
      'What happened (optional): ',
      '',
      '```',
      problemText(p),
      `Browser: ${browser}`,
      '```',
      '',
      'Read this before you submit it: these details came from My Tasks on your device.',
    ].join('\n'),
    REPORT_CHARS,
  );
  return `${ISSUES_URL}?${new URLSearchParams({ title, body }).toString()}`;
}
