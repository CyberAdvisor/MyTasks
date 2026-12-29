/**
 * Search matching, Quick Find, saved searches and search routes (FR-9, FR-15).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../src/lib/db/database';
import * as repo from '../src/lib/db/repo';
import { type BuiltInList } from '../src/lib/model/lists';
import {
  deadlineTodos,
  defaultSearchName,
  fold,
  isEmptyFilter,
  openMatchCount,
  quickFind,
  searchResults,
  searchTodos,
} from '../src/lib/model/search';
import { upgradeList } from '../src/lib/db/migrations';
import { isValidRecord } from '../src/lib/sync/validate';
import { project, snap, snapshotOf, todo } from './helpers';

const LIST_TITLES: Record<BuiltInList, string> = {
  inbox: 'Inbox',
  today: 'Today',
  scheduled: 'Scheduled',
  unscheduled: 'Unscheduled',
  deferred: 'Deferred',
  logbook: 'Completed',
  trash: 'Trash',
};

const reset = async () => {
  await db.delete();
  await db.open();
};

describe('search matching', () => {
  it('ignores case and accents', () => {
    expect(fold('Café ÉTÉ')).toBe('cafe ete');
    const s = snapshotOf({ todos: [todo({ title: 'Book the Café' })] });
    expect(searchTodos(s, { query: 'cafe book', tagIds: [] }).open).toHaveLength(1);
  });

  it('needs every word, found in title, notes or checklist', () => {
    const t = todo({ title: 'Plan trip', notes: 'flights to Denver' });
    const c = { ...todo(), todoId: t.id, title: 'Pack boots', completed: false };
    const s = snapshotOf({ todos: [t], checklistItems: [c] });
    expect(searchTodos(s, { query: 'trip denver boots', tagIds: [] }).open).toEqual([t]);
    expect(searchTodos(s, { query: 'trip paris', tagIds: [] }).open).toEqual([]);
  });

  it('matches nothing for an empty search', () => {
    const s = snapshotOf({ todos: [todo({ title: 'x' })] });
    expect(searchTodos(s, { query: '  ', tagIds: [] }).open).toEqual([]);
  });

  it('skips the Trash and lists completed matches apart, newest first', () => {
    const open = todo({ title: 'milk' });
    const old = todo({ title: 'milk', status: 'completed', completedAt: '2026-11-01T10:00:00Z' });
    const recent = todo({ title: 'milk', status: 'canceled', completedAt: '2026-11-08T10:00:00Z' });
    const trashed = todo({ title: 'milk', trashedAt: '2026-11-08T10:00:00Z' });
    const s = snapshotOf({ todos: [old, trashed, open, recent] });
    expect(searchTodos(s, { query: 'milk', tagIds: [] })).toEqual({ open: [open], logged: [recent, old] });
  });

  it('requires every tag, including inherited ones', () => {
    const p = project({ tagIds: ['work'] });
    const both = todo({ title: 'a', projectId: p.id, tagIds: ['urgent'] });
    const one = todo({ title: 'a', tagIds: ['urgent'] });
    const s = snapshotOf({ projects: [p], todos: [both, one] });
    expect(searchTodos(s, { query: '', tagIds: ['urgent', 'work'] }).open).toEqual([both]);
    expect(openMatchCount(s, { query: 'a', tagIds: ['urgent'] })).toBe(2);
  });

  it('groups results by Area and Project', () => {
    const p = project({ title: 'Home' });
    const loose = todo({ title: 'paint' });
    const inP = todo({ title: 'paint', projectId: p.id });
    const s = snapshotOf({ projects: [p], todos: [inP, loose] });
    const r = searchResults(s, { query: 'paint', tagIds: [] });
    expect(r.groups.map((g) => g.title)).toEqual(['No project', 'Home']);
  });

  it('names a new saved search after its text, else its tags', () => {
    const tag = { ...todo(), title: 'Errands', shortcut: null, parentTagId: null };
    const s = snapshotOf({ tags: [tag] });
    expect(defaultSearchName({ query: ' milk ', tagIds: [] }, s)).toBe('milk');
    expect(defaultSearchName({ query: '', tagIds: [tag.id] }, s)).toBe('Errands');
  });

  it('lists open deadlines soonest first', () => {
    const late = todo({ deadline: '2026-12-01' });
    const soon = todo({ deadline: '2026-11-10' });
    const s = snapshotOf({ todos: [late, todo(), soon, todo({ deadline: '2026-11-01', status: 'completed' })] });
    expect(deadlineTodos(s)).toEqual([soon, late]);
  });
});

describe('the priority filter (FR-15.1)', () => {
  const p1 = todo({ title: 'a', priority: 1, prioritySource: 'user' });
  const autoP1 = todo({ title: 'b', priority: 1, prioritySource: 'auto' });
  const p2 = todo({ title: 'c', priority: 2, prioritySource: 'user', tagIds: ['work'] });
  const none = todo({ title: 'd', tagIds: ['work'] });
  const doneP1 = todo({ title: 'e', priority: 1, status: 'completed', completedAt: '2026-11-08T10:00:00Z' });
  const s = snapshotOf({ todos: [p1, autoP1, p2, none, doneP1] });

  it('matches any of the chosen priorities, the shown one whoever set it, and 0 for none', () => {
    expect(searchTodos(s, { query: '', tagIds: [], priorities: [1] })).toEqual({ open: [p1, autoP1], logged: [doneP1] });
    expect(searchTodos(s, { query: '', tagIds: [], priorities: [2, 0] }).open).toEqual([p2, none]);
    expect(openMatchCount(s, { query: '', tagIds: [], priorities: [0] })).toBe(1);
  });

  it('combines with the tags and the text', () => {
    expect(searchTodos(s, { query: '', tagIds: ['work'], priorities: [2] }).open).toEqual([p2]);
    expect(searchTodos(s, { query: 'a', tagIds: [], priorities: [1, 2] }).open).toEqual([p1]);
  });

  it('is a search of its own with no text, named after its priorities', () => {
    expect(isEmptyFilter({ query: '', tagIds: [], priorities: [] })).toBe(true);
    expect(isEmptyFilter({ query: '', tagIds: [], priorities: [0] })).toBe(false);
    const labels = ['Do Today', 'This Week', 'P3', 'P4', 'P5'];
    expect(defaultSearchName({ query: '', tagIds: [], priorities: [0, 1] }, s, labels)).toBe('Do Today, No priority');
  });

  it('offers a priority in Quick Find by its label or P number, with its open tasks counted', () => {
    const labels = ['Do Today', 'P2', 'P3', 'P4', 'P5'];
    const first = quickFind(s, 'p1', LIST_TITLES, undefined, [], labels)[0];
    expect(first).toEqual({ kind: 'priority', priority: 1, title: 'Priority: Do Today', count: 2 });
    expect(quickFind(s, 'do today', LIST_TITLES, undefined, [], labels).some((r) => r.kind === 'priority' && r.priority === 1)).toBe(true);
    expect(quickFind(s, 'no priority', LIST_TITLES, undefined, [], labels)[0]).toMatchObject({ kind: 'priority', priority: 0, count: 1 });
    expect(quickFind(s, 'milk', LIST_TITLES, undefined, [], labels).some((r) => r.kind === 'priority')).toBe(false);
  });

  it('is stored, checked and upgraded with the saved search (schema 17)', async () => {
    await reset();
    const id = await repo.createSavedSearch({ title: 'Top', query: '', tagIds: [], priorities: new Proxy([0, 2, 1], {}) as never });
    expect((await db.savedSearches.get(id))!.priorities).toEqual([1, 2, 0]);
    await repo.updateSavedSearch(id, { priorities: [5] });
    const saved = (await db.savedSearches.get(id))!;
    expect(saved.priorities).toEqual([5]);
    expect(isValidRecord('savedSearches', saved)).toBe(true);
    expect(isValidRecord('savedSearches', { ...saved, priorities: [6] })).toBe(false);
    expect(isValidRecord('savedSearches', { ...saved, priorities: [1, 1] })).toBe(false);
    const { priorities: _, ...old } = saved;
    expect(isValidRecord('savedSearches', old)).toBe(false);
    const tables = { areas: [], projects: [], headings: [], todos: [], checklistItems: [], tags: [], contexts: [], savedSearches: [old] };
    const list = upgradeList({ app: 'mytasks', schema: 16, tables, settings: [] }, 17) as unknown as {
      tables: { savedSearches: { priorities: unknown }[] };
    };
    expect(list.tables.savedSearches[0].priorities).toEqual([]);
  });
});

describe('Quick Find', () => {
  it('lists named items first, then tasks (open before completed), then a search row', () => {
    const p = project({ title: 'Garden' });
    const done = todo({ title: 'Garden hose', status: 'completed', completedAt: '2026-11-01T00:00:00Z' });
    const open = todo({ title: 'Garden seeds' });
    const s = snapshotOf({ projects: [p], todos: [done, open] });
    const kinds = quickFind(s, 'garden', LIST_TITLES).map((r) => (r.kind === 'todo' ? `todo:${r.logged}` : r.kind));
    expect(kinds).toEqual(['project', 'todo:false', 'todo:true', 'search']);
  });

  it('finds built-in lists and filters by name', () => {
    const titles = quickFind(snapshotOf(), 'dead', LIST_TITLES).map((r) => ('title' in r ? r.title : r.kind));
    expect(titles).toEqual(['Deadlines', 'search']);
    expect(quickFind(snapshotOf(), 'tod', LIST_TITLES)[0]).toMatchObject({ kind: 'list', list: 'today' });
  });

  it('returns nothing for an empty query', () => {
    expect(quickFind(snapshotOf(), ' ', LIST_TITLES)).toEqual([]);
  });

  it('finds daily notes holding every word, newest first, after the tasks (FR-24.5)', () => {
    const s = snapshotOf({ todos: [todo({ title: 'Call the vet' })] });
    const notes = [
      { date: '2026-11-20', text: '- Biscuit to the **vet**\n- Rain all day' },
      { date: '2026-11-24', text: '- Vet: next visit in March' },
      { date: '2026-11-25', text: '- Recorded episode 42' },
      { date: '2026-11-26', text: '' },
    ];
    const found = quickFind(s, 'vet', LIST_TITLES, undefined, notes);
    expect(found.map((r) => r.kind)).toEqual(['todo', 'note', 'note', 'search']);
    expect(found[1]).toEqual({ kind: 'note', date: '2026-11-24', title: 'Daily note · Tue, Nov 24', line: 'Vet: next visit in March' });
    expect(found[2]).toMatchObject({ date: '2026-11-20', line: 'Biscuit to the **vet**' });
    expect(quickFind(s, 'vet rain', LIST_TITLES, undefined, notes).filter((r) => r.kind === 'note')).toHaveLength(1);
  });
});

describe('saved search operations', () => {
  beforeEach(reset);

  it('creates, edits, reorders and deletes saved searches', async () => {
    // Both made in the same millisecond: their ids then sort at random, so
    // the order is read from sortKey, as the sidebar reads it.
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 11, 3, 12));
    const a = await repo.createSavedSearch({ title: ' Milk ', query: ' milk ', tagIds: [] });
    const b = await repo.createSavedSearch({ title: 'B', query: 'b', tagIds: ['t1'] });
    clock.mockRestore();
    const inOrder = <T extends { sortKey: string }>(list: T[]) => [...list].sort((x, y) => (x.sortKey < y.sortKey ? -1 : 1));
    let s = await snap();
    expect(inOrder(s.savedSearches).map((x) => [x.title, x.query])).toEqual([
      ['Milk', 'milk'],
      ['B', 'b'],
    ]);

    await repo.updateSavedSearch(a, { title: 'Dairy', query: 'milk cheese', tagIds: ['t2'] });
    expect(await db.savedSearches.get(a)).toMatchObject({ title: 'Dairy', query: 'milk cheese', tagIds: ['t2'] });

    await repo.placeSavedSearch(b, [b, a]);
    s = await snap();
    expect(inOrder(s.savedSearches).map((x) => x.id)).toEqual([b, a]);

    const t = await repo.createTodo({ title: 'milk cheese' });
    await repo.deleteSavedSearch(a);
    s = await snap();
    expect(s.savedSearches.map((x) => x.id)).toEqual([b]);
    expect(await db.todos.get(t)).toBeDefined();
  });

  it('stores a reactive tag list from the edit dialog as plain data', async () => {
    const id = await repo.createSavedSearch({ title: 'x', query: 'x', tagIds: [] });
    // Svelte state arrays are proxies, which IndexedDB cannot clone.
    await repo.updateSavedSearch(id, { tagIds: new Proxy(['t1'], {}) });
    expect((await db.savedSearches.get(id))!.tagIds).toEqual(['t1']);
  });

  it('removes a deleted tag from saved searches', async () => {
    const tag = await repo.createTag('Errands');
    const id = await repo.createSavedSearch({ title: 'x', query: '', tagIds: [tag] });
    await repo.deleteTag(tag);
    expect((await db.savedSearches.get(id))!.tagIds).toEqual([]);
  });

});

describe('search and day routes', () => {
  it('round-trips search, saved search, filter and day routes', async () => {
    const { hrefFor, parseHash } = await import('../src/lib/state/route');
    const search = { kind: 'search' as const, query: 'milk & eggs', tagIds: ['t1', 't2'] };
    expect(parseHash(hrefFor(search))).toEqual(search);
    // Priorities (FR-15.1): 0 is none; anything else is left out.
    const byPriority = { kind: 'search' as const, query: '', tagIds: [], priorities: [1, 0] as (0 | 1)[] };
    expect(parseHash(hrefFor(byPriority))).toEqual(byPriority);
    expect(parseHash('#/search?q=&p=9&p=x&p=2&p=2')).toEqual({ kind: 'search', query: '', tagIds: [], priorities: [2] });
    expect(parseHash('#/saved/abc')).toEqual({ kind: 'saved', id: 'abc' });
    expect(parseHash('#/filter/deadlines')).toEqual({ kind: 'filter', filter: 'deadlines' });
    expect(parseHash('#/filter/toString')).toEqual({ kind: 'home' });
    // A day of the sidebar calendar (FR-24.3); a date that isn't real goes Home.
    expect(parseHash(hrefFor({ kind: 'day', date: '2026-11-24' }))).toEqual({ kind: 'day', date: '2026-11-24' });
    expect(parseHash('#/day/2026-02-30')).toEqual({ kind: 'home' });
    expect(parseHash('#/day')).toEqual({ kind: 'home' });
  });

  it('round-trips Settings categories, and #/settings/notes opens Your data (FR-25.1)', async () => {
    const { hrefFor, parseHash } = await import('../src/lib/state/route');
    const { SETTINGS_CATEGORIES } = await import('../src/lib/model/settingsCategories');
    expect(SETTINGS_CATEGORIES.map((c) => c.id)).toEqual(['general', 'sync', 'data', 'lists', 'tags', 'calendar', 'contact', 'about']);
    for (const { id } of SETTINGS_CATEGORIES) {
      expect(parseHash(hrefFor({ kind: 'settings', category: id }))).toEqual({ kind: 'settings', category: id });
    }
    expect(parseHash('#/settings')).toEqual({ kind: 'settings' });
    expect(parseHash('#/settings/notes')).toEqual({ kind: 'settings', category: 'data', section: 'notes' });
    expect(hrefFor({ kind: 'settings', category: 'data', section: 'notes' })).toBe('#/settings/notes');
    expect(parseHash('#/settings/constructor')).toEqual({ kind: 'settings' });
  });
});
