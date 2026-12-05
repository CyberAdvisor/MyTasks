/**
 * Priority settings and the automatic priority rules (FR-14).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/lib/db/database';
import * as repo from '../src/lib/db/repo';
import { addDays, today } from '../src/lib/model/dates';
import { priorityRules } from '../src/lib/model/priority';
import { DEFAULT_SETTINGS, readSettings, type AppSettings } from '../src/lib/model/settings';
import { todo } from './helpers';

const REF = '2026-11-09'; // a Monday

const ON = DEFAULT_SETTINGS;

const OFF: AppSettings = { ...DEFAULT_SETTINGS, autoP1: false, defaultP2: false };

describe('settings', () => {
  it('uses defaults and rejects empty labels', () => {
    expect(readSettings([])).toEqual(DEFAULT_SETTINGS);
    const s = readSettings([
      { key: 'priorityLabels', value: ['Urgent', '  ', 'Normal'] },
      { key: 'autoP1', value: false },
      { key: 'defaultP2', value: 'yes' }, // invalid, falls back
    ]);
    expect(s.priorityLabels).toEqual(['Urgent', 'P2', 'Normal', 'P4', 'P5']);
    expect(s.autoP1).toBe(false);
    expect(s.defaultP2).toBe(true);
  });
});

describe('automatic priority rules', () => {
  it('gives P2 to a task entering Today with no priority', () => {
    expect(priorityRules(todo({ startDate: REF }), REF, ON)).toEqual({ priority: 2, prioritySource: 'auto', priorityBeforeAuto: null });
    expect(priorityRules(todo({ startDate: addDays(REF, 1) }), REF, ON)).toBeNull();
    expect(priorityRules(todo({ startDate: REF }), REF, OFF)).toBeNull();
  });

  it('sets P1 when due, remembering the previous automatic value', () => {
    const t = todo({ startDate: REF, deadline: REF });
    expect(priorityRules(t, REF, ON)).toEqual({ priority: 1, prioritySource: 'auto', priorityBeforeAuto: 2 });
    const deadlineOnly = todo({ deadline: addDays(REF, -1) });
    expect(priorityRules(deadlineOnly, REF, ON)).toEqual({ priority: 1, prioritySource: 'auto', priorityBeforeAuto: null });
  });

  it('restores the earlier value when the task is no longer due', () => {
    const wasP2 = todo({ startDate: REF, priority: 1, prioritySource: 'auto', priorityBeforeAuto: 2 });
    expect(priorityRules(wasP2, REF, ON)).toEqual({ priority: 2, prioritySource: 'auto', priorityBeforeAuto: null });
    const wasNone = todo({ priority: 1, prioritySource: 'auto', priorityBeforeAuto: null });
    expect(priorityRules(wasNone, REF, ON)).toEqual({ priority: null, prioritySource: null, priorityBeforeAuto: null });
  });

  it('never changes a priority the user chose; a chosen "None" in Today only while Default P2 is off', () => {
    expect(priorityRules(todo({ deadline: REF, priority: 4, prioritySource: 'user' }), REF, ON)).toBeNull();
    const none = todo({ startDate: REF, priority: null, prioritySource: 'user' });
    expect(priorityRules(none, REF, { ...ON, defaultP2: false })).toBeNull();
    expect(priorityRules(none, REF, ON)).toEqual({ priority: 2, prioritySource: 'auto', priorityBeforeAuto: null });
  });

  it('freezes closed tasks and leaves priorities when a rule is off', () => {
    expect(priorityRules(todo({ status: 'completed', deadline: REF }), REF, ON)).toBeNull();
    const autoP1 = todo({ priority: 1, prioritySource: 'auto', priorityBeforeAuto: 2 });
    expect(priorityRules(autoP1, REF, OFF)).toBeNull();
  });

  it('is idempotent', () => {
    const t = todo({ startDate: REF, deadline: REF });
    const once = { ...t, ...priorityRules(t, REF, ON)! };
    expect(priorityRules(once, REF, ON)).toBeNull();
  });
});

describe('priority operations', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  const row = async (id: string) => (await db.todos.get(id))!;

  it('applies P2 and P1 as When and deadline change, and restores P2', async () => {
    const id = await repo.createTodo({ title: 'x' });
    expect((await row(id)).priority).toBeNull();
    await repo.setWhen(id, { kind: 'today' });
    expect((await row(id)).priority).toBe(2);
    await repo.setDeadline(id, today());
    expect((await row(id)).priority).toBe(1);
    await repo.setDeadline(id, null);
    expect((await row(id)).priority).toBe(2);
  });

  it('respects user priorities and switched-off rules', async () => {
    const id = await repo.createTodo({ title: 'x' });
    await repo.setPriority(id, 3);
    await repo.setDeadline(id, today());
    expect((await row(id)).priority).toBe(3);

    await repo.setSetting('autoP1', false);
    const other = await repo.createTodo({ title: 'y', startDate: today() });
    await repo.setDeadline(other, today());
    expect((await row(other)).priority).toBe(2);
  });

  it('picks up a start date arriving in the sweep', async () => {
    const id = await repo.createTodo({ title: 'x', startDate: addDays(today(), 1) });
    expect((await row(id)).priority).toBeNull();
    await db.todos.update(id, { startDate: today() }); // as if a day had passed
    await repo.sweepRules();
    expect((await row(id)).priority).toBe(2);
  });

  it('turning a rule back on applies it to existing tasks', async () => {
    await repo.setSetting('defaultP2', false);
    const id = await repo.createTodo({ title: 'x', startDate: today() });
    expect((await row(id)).priority).toBeNull();
    await repo.setSetting('defaultP2', true);
    expect((await row(id)).priority).toBe(2);
  });

  it('a None chosen in Today becomes P2 while Default P2 is on; other choices stay (FR-14.15)', async () => {
    const none = await repo.createTodo({ title: 'None', startDate: today() });
    await repo.setPriority(none, null);
    expect(await row(none)).toMatchObject({ priority: 2, prioritySource: 'auto' });
    // One left from before this rule: the sweep gives it P2 too.
    const old = await repo.createTodo({ title: 'Old', startDate: today() });
    await db.todos.update(old, { priority: null, prioritySource: 'user' });
    await repo.sweepRules();
    expect(await row(old)).toMatchObject({ priority: 2, prioritySource: 'auto' });
    // A priority other than None is kept.
    const p4 = await repo.createTodo({ title: 'P4', startDate: today() });
    await repo.setPriority(p4, 4);
    await repo.sweepRules();
    expect(await row(p4)).toMatchObject({ priority: 4, prioritySource: 'user' });
  });

  it('a None chosen in Today holds there while Default P2 is off; elsewhere, or entering Today again, it is no choice (FR-14.15)', async () => {
    await repo.setSetting('defaultP2', false);
    // Chosen in Today: kept through the sweep, no P2.
    const inToday = await repo.createTodo({ title: 'In Today', startDate: today() });
    await repo.setPriority(inToday, null);
    await repo.sweepRules();
    expect(await row(inToday)).toMatchObject({ priority: null, prioritySource: 'user' });
    await repo.setSetting('defaultP2', true);
    // A new start date enters Today afresh: P2.
    await repo.setWhen(inToday, { kind: 'today' });
    expect((await row(inToday)).priority).toBe(2);

    // Chosen outside Today: no choice, so it gets P2 on entering Today.
    const later = await repo.createTodo({ title: 'Later', startDate: addDays(today(), 1) });
    await repo.setPriority(later, null);
    expect((await row(later)).prioritySource).toBeNull();
    await db.todos.update(later, { startDate: today() }); // as if a day had passed
    await repo.sweepRules();
    expect((await row(later)).priority).toBe(2);

    // Left from an older version outside Today: freed by the sweep, then a deadline brings P1.
    const old = await repo.createTodo({ title: 'Old' });
    await db.todos.update(old, { priority: null, prioritySource: 'user' });
    await repo.sweepRules();
    expect((await row(old)).prioritySource).toBeNull();
    await repo.setDeadline(old, today());
    expect((await row(old)).priority).toBe(1);
  });

  it('a repeating task’s chosen None isn’t carried to its copies (FR-14.15)', async () => {
    const id = await repo.createTodo({ title: 'Daily' });
    await db.todos.update(id, { priority: null, prioritySource: 'user' });
    await repo.setRepeat(id, { mode: 'fixed', unit: 'day', interval: 1, weekdays: [], days: [], month: null, endCount: null, endDate: null, made: 0, deadlineDays: null, paused: false }, today());
    const copy = (await db.todos.toArray()).find((t) => t.repeatOf === id)!;
    expect(copy).toMatchObject({ priority: 2, prioritySource: 'auto' });
  });

  it('keeps the priority of completed tasks', async () => {
    const id = await repo.createTodo({ title: 'x', startDate: today() });
    await repo.setTodoStatus(id, 'completed');
    await repo.setDeadline(id, today());
    expect((await row(id)).priority).toBe(2);
  });
});
