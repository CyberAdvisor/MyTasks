/**
 * Problems on this device (FR-25.2): the log, kept in localStorage on this
 * device only, and the one problem the sidebar shows. See model/problems.ts.
 */
import { addProblem, describeError, readProblems, type Problem, type ProblemSource } from '../model/problems';
import { versionLabel } from '../version';

/** The log's localStorage key; one log for the device, whichever gist is open. */
export const PROBLEMS_KEY = 'mytasks-problems';

class Problems {
  /** The log, newest first. */
  log = $state<Problem[]>(load());
  /** The problem the sidebar's red line shows, or null. */
  shown = $state<Problem | null>(null);
  /** Whether its dialog is open. */
  open = $state(false);

  /** Log a failure of `where` and show it in the sidebar. */
  record(where: ProblemSource, e: unknown): void {
    console.error(where === 'error' ? 'Unexpected error' : where === 'capture' ? 'Adding tasks with Siri' : `The ${where} check failed`, e);
    const p: Problem = { at: Date.now(), version: versionLabel(), where, ...describeError(e) };
    this.log = addProblem(this.log, p);
    save(this.log);
    this.shown = p;
  }

  /** `where` ran without failing: its line clears, as the problem is gone. */
  succeeded(where: ProblemSource): void {
    if (this.shown?.where === where) {
      this.shown = null;
      this.open = false;
    }
  }

  /** Hide the line; the log keeps the problem. */
  dismiss(): void {
    this.shown = null;
    this.open = false;
  }

  /** Empty the log (Settings › About My Tasks › Clear). */
  clear(): void {
    this.log = [];
    save(this.log);
  }
}

function load(): Problem[] {
  try {
    return readProblems(localStorage.getItem(PROBLEMS_KEY));
  } catch {
    return [];
  }
}

function save(log: Problem[]): void {
  try {
    if (log.length) localStorage.setItem(PROBLEMS_KEY, JSON.stringify(log));
    else localStorage.removeItem(PROBLEMS_KEY);
  } catch {
    /* not remembered; the line still shows */
  }
}

export const problems = new Problems();

/** Run one of the return check's jobs, logging a failure and clearing its line on success. */
export async function runJob(where: Exclude<ProblemSource, 'error'>, job: () => Promise<void>): Promise<void> {
  try {
    await job();
    problems.succeeded(where);
  } catch (e) {
    problems.record(where, e);
  }
}
