/**
 * Problems on this device (FR-25.2): the log, the sidebar's line and Report it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ISSUES_URL,
  PROBLEMS_KEPT,
  REPEAT_MS,
  addProblem,
  describeError,
  isHarmless,
  isNetworkError,
  logText,
  readProblems,
  reportUrl,
  type Problem,
} from '../src/lib/model/problems';
import { PROBLEMS_KEY, problems, runJob } from '../src/lib/state/problems.svelte';

const problem = (at: number, message = 'TypeError: x is undefined', where: Problem['where'] = 'rules'): Problem => ({
  at,
  version: 'v1.25.0 (abc1234)',
  where,
  message,
  stack: 'at sweepRules (index.js:1:2)',
});

describe('the problem log', () => {
  it('keeps the newest first, at most PROBLEMS_KEPT', () => {
    let log: Problem[] = [];
    for (let i = 0; i < PROBLEMS_KEPT + 5; i++) log = addProblem(log, problem(i * REPEAT_MS, `Error ${i}`));
    expect(log).toHaveLength(PROBLEMS_KEPT);
    expect(log[0].message).toBe(`Error ${PROBLEMS_KEPT + 4}`);
  });

  it("doesn't log the same problem again within REPEAT_MS, but does after it or from another source", () => {
    let log = addProblem([], problem(0));
    log = addProblem(log, problem(REPEAT_MS - 1));
    expect(log).toHaveLength(1);
    log = addProblem(log, problem(REPEAT_MS - 1, 'TypeError: x is undefined', 'completed'));
    expect(log).toHaveLength(2);
    log = addProblem(log, problem(3 * REPEAT_MS, 'TypeError: x is undefined', 'completed'));
    expect(log).toHaveLength(3);
    // Another problem in between doesn't make a repeat count as new (a failed sync between two failed checks, 1.28.0).
    log = addProblem(log, problem(3 * REPEAT_MS + 1, 'Error: sync', 'error'));
    log = addProblem(log, problem(3 * REPEAT_MS + 2, 'TypeError: x is undefined', 'completed'));
    expect(log).toHaveLength(4);
  });

  it('reads the stored log field by field, leaving out what doesn\'t fit', () => {
    const good = problem(5);
    // Adding tasks with Siri, removed in 1.27.0, logged as 'capture': left out.
    const siri = { ...problem(6, "Reminders for My Tasks aren't being taken in"), where: 'capture' };
    const raw = JSON.stringify([good, siri, { ...good, where: 'sync' }, { ...good, at: 'soon' }, null, 'text', { ...good, stack: 3 }]);
    expect(readProblems(raw)).toEqual([good]);
    expect(readProblems('not json')).toEqual([]);
    expect(readProblems('{"at":1}')).toEqual([]);
    expect(readProblems(null)).toEqual([]);
  });

  it('describes an error by name, message and the top of its stack', () => {
    const e = new TypeError("undefined is not an object (evaluating 'e.tagIds.includes')");
    const d = describeError(e);
    expect(d.message).toBe("TypeError: undefined is not an object (evaluating 'e.tagIds.includes')");
    expect(d.stack.split('\n')[0]).not.toBe(d.message);
    expect(describeError(new Error('Read refused\n UnknownError: Read refused')).message).toBe('Error: Read refused');
    expect(describeError('plain text')).toEqual({ message: 'plain text', stack: '' });
    expect(describeError(new Error('x'.repeat(2000))).message.length).toBeLessThanOrEqual(500);
  });

  it("doesn't count being offline, the browser's layout notice or another script's error as a problem", () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError(new TypeError('Load failed'))).toBe(true);
    expect(isNetworkError(new TypeError('x is undefined'))).toBe(false);
    expect(isHarmless('ResizeObserver loop completed with undelivered notifications.')).toBe(true);
    expect(isHarmless('TypeError: x')).toBe(false);
    // A script that isn't the app's (a browser extension's): the browser gives this message and no error.
    expect(isHarmless('Script error.', null)).toBe(true);
    // The app's own errors always come with the error itself.
    expect(isHarmless('Script error.', new Error('Script error.'))).toBe(false);
    expect(isHarmless('Error: Script error. in a longer message', null)).toBe(false);
  });

  it('prefills a GitHub issue with the details and the browser only', () => {
    const url = new URL(reportUrl(problem(Date.UTC(2026, 11, 5, 15, 40)), 'Safari 26'));
    expect(url.origin + url.pathname).toBe(ISSUES_URL);
    expect(url.searchParams.get('title')).toBe('The daily check failed: TypeError: x is undefined');
    const body = url.searchParams.get('body')!;
    expect(body).toContain('What failed: The daily check: priorities and repeats');
    expect(body).toContain('Version: v1.25.0 (abc1234)');
    expect(body).toContain('Browser: Safari 26');
    expect(body).toContain('at sweepRules');
    expect(logText([problem(1), problem(2)]).split('\n\n')).toHaveLength(2);
  });
});

describe("the sidebar's problem line", () => {
  beforeEach(() => {
    localStorage.clear();
    problems.clear();
    problems.dismiss();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it("shows a failed job until that job next succeeds, and keeps it in this device's log", async () => {
    await runJob('rules', () => Promise.reject(new TypeError('x is undefined')));
    expect(problems.shown?.where).toBe('rules');
    expect(readProblems(localStorage.getItem(PROBLEMS_KEY))[0].message).toBe('TypeError: x is undefined');

    await runJob('completed', () => Promise.resolve());
    expect(problems.shown?.where).toBe('rules'); // another job's success leaves it

    await runJob('rules', () => Promise.resolve());
    expect(problems.shown).toBeNull();
    expect(problems.log).toHaveLength(1);
  });

  it('Dismiss hides the line and Clear empties the log', () => {
    problems.record('error', new Error('boom'));
    problems.dismiss();
    expect(problems.shown).toBeNull();
    expect(problems.log).toHaveLength(1);
    problems.clear();
    expect(problems.log).toEqual([]);
    expect(localStorage.getItem(PROBLEMS_KEY)).toBeNull();
  });
});
