/**
 * A real OmniFocus 4 plain-text export (FR-12.17) of a test folder (File ›
 * Export… › Plain Text, View Options › All): a sequential project with a
 * note and a due date; a flagged task with an estimate, nested tags, a
 * two-line note, a due and a defer date; a weekly repeat counted from
 * completion; an action group; a completed and a dropped task; a planned
 * date; a single-action list; and an on-hold project, which the export
 * writes without its task. Shared by tests/omnifocus.test.ts and
 * e2e/import.spec.ts.
 */
export const OMNIFOCUS_EXPORT =
  '- Claude test project @parallel(false) @autodone(false) @due(2026-12-20 17:00)\n\tProject note\n\n\t- Due and deferred @parallel(true) @autodone(false) @flagged @estimate(30m) @context(Claude test tag) @tags(Claude test tag, Claude test tag : Child tag) @due(2026-12-10 17:00) @defer(2026-12-05 08:00)\n\t\tA note, with a comma and "quotes"\n\t\tand a second line\n\n\t- Repeats weekly @parallel(true) @autodone(false) @due(2026-12-07 09:00) @repeat-rule(FREQ=WEEKLY;BYDAY=MO) @repeat-method(due-after-completion) @repeat-schedule-type(from-completion) @repeat-anchor-date(dateDue)\n\t- Has subtasks @parallel(true) @autodone(false)\n\t\t- Subtask one @parallel(true) @autodone(false)\n\t\t- Subtask two @parallel(true) @autodone(false)\n\t- Completed task @parallel(true) @autodone(false) @done(2026-12-02 06:16)\n\t- Dropped task @parallel(true) @autodone(false) @dropped(2026-12-02 06:16)\n\t- Planned date @parallel(true) @autodone(false) @planned(2026-12-08 10:00)\n- Claude test list @parallel(true) @autodone(false)\n\t- Single action @parallel(true) @autodone(false)\n- Claude test on hold @parallel(true) @autodone(false)\n';
