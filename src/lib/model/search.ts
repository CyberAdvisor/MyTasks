/**
 * Search (design doc, Sections 5.7 and 5.11: FR-9, FR-15).
 *
 * Pure functions over the snapshot. Quick Find, the search results page and
 * saved searches all use the same matching rule, so a saved search always
 * shows what the same search would show.
 *
 * Matching rule (FR-9.2): case and accents are ignored, and every word of the
 * query must appear in the to-do's title, notes, checklist text or context
 * name (FR-18.6). A search may also require tags, a context and priorities
 * (FR-15.1). To-dos in the Trash never match.
 */
import {
  groupByContainer,
  isClosed,
  isOpen,
  visibleTodos,
  type BuiltInList,
  type Snapshot,
  type TodoGroup,
  type WaitingItems,
} from './lists';
import { bySortKey } from './order';
import { contextTitle } from './contexts';
import { carriesTag } from './tags';
import type { ID, LocalDate, PriorityChoice, SavedSearch, Todo } from './types';
import { DEFAULT_PRIORITY_LABELS } from './settings';
import { formatWeekdayDate } from './dates';

/**
 * What to search for: words, tags a to-do must all carry, an optional context,
 * and priorities a to-do must have one of (0 for none; empty for any).
 */
export interface SearchFilter {
  query: string;
  tagIds: ID[];
  contextId?: ID | null;
  priorities?: PriorityChoice[];
}

/** The priorities a search can require, in the order they're offered: P1 to P5, then None (FR-15.1). */
export const PRIORITY_CHOICES: PriorityChoice[] = [1, 2, 3, 4, 5, 0];

/** A priority choice's name: the user's label, or "No priority" for 0. */
export function priorityChoiceLabel(p: PriorityChoice, labels: string[]): string {
  return p === 0 ? 'No priority' : (labels[p - 1] ?? `P${p}`);
}

/** The names of a filter's priorities, in the order they're offered. */
export function priorityNames(f: SearchFilter, labels: string[]): string[] {
  return PRIORITY_CHOICES.filter((p) => f.priorities?.includes(p)).map((p) => priorityChoiceLabel(p, labels));
}

/** Built-in searches offered by Quick Find (FR-9.3). */
export type BuiltInFilter = 'deadlines' | 'projects' | 'logged-projects';

export const FILTER_TITLES: Record<BuiltInFilter, string> = {
  deadlines: 'Deadlines',
  projects: 'All Projects',
  'logged-projects': 'Completed Projects',
};

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

/** Lower-case text with accents removed, for comparing. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** The words of a query, folded. An empty query has no words. */
function queryWords(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean);
}

/** Does every word appear in `text`? (`text` must already be folded.) */
function hasAll(text: string, words: string[]): boolean {
  return words.every((w) => text.includes(w));
}

/** Folded searchable text of each to-do: title, notes, checklist and context name. */
function searchText(todos: Todo[], s: Snapshot): Map<ID, string> {
  const checklist = new Map<ID, string[]>();
  for (const c of s.checklistItems) {
    if (!checklist.has(c.todoId)) checklist.set(c.todoId, []);
    checklist.get(c.todoId)!.push(c.title);
  }
  return new Map(
    todos.map((t) => [
      t.id,
      fold([t.title, t.notes, ...(checklist.get(t.id) ?? []), contextTitle(t.contextId, s)].join('\n')),
    ]),
  );
}

/** Is the filter empty (no words, tags, context or priorities)? An empty filter matches nothing. */
export function isEmptyFilter(f: SearchFilter): boolean {
  return !queryWords(f.query).length && !f.tagIds.length && !f.contextId && !f.priorities?.length;
}

/**
 * To-dos matching a filter: open ones first (in container order, for
 * grouping), then completed and canceled ones, newest first (FR-9.2).
 */
export function searchTodos(s: Snapshot, f: SearchFilter): { open: Todo[]; logged: Todo[] } {
  if (isEmptyFilter(f)) return { open: [], logged: [] };
  const words = queryWords(f.query);
  const candidates = visibleTodos(s).filter((t) => isOpen(t) || isClosed(t));
  const text = searchText(candidates, s);
  const matches = candidates.filter(
    (t) =>
      hasAll(text.get(t.id)!, words) &&
      (!f.tagIds.length || f.tagIds.every((id) => carriesTag(t, id, s))) &&
      (!f.contextId || t.contextId === f.contextId) &&
      // The priority the task shows, the user's or an automatic one (FR-15.1).
      (!f.priorities?.length || f.priorities.includes(t.priority ?? 0)),
  );
  return {
    open: bySortKey(matches.filter(isOpen)),
    logged: matches
      .filter(isClosed)
      .sort((a, b) => ((a.completedAt ?? '') < (b.completedAt ?? '') ? 1 : -1)),
  };
}

/** Search results grouped by Area and Project, with logged matches apart (FR-15.4). */
export function searchResults(s: Snapshot, f: SearchFilter): { groups: TodoGroup[]; logged: Todo[] } {
  const { open, logged } = searchTodos(s, f);
  return { groups: groupByContainer(open, s), logged };
}

/** Count of open to-dos matching a saved search, for the sidebar (FR-15.3). */
export function openMatchCount(s: Snapshot, f: SearchFilter): number {
  return searchTodos(s, f).open.length;
}

/** Saved searches in sidebar order. */
export function savedSearchesInOrder(s: Snapshot): SavedSearch[] {
  return bySortKey(s.savedSearches);
}

/**
 * Default name for a new saved search: the search text, else the tag,
 * context and priority names (FR-15.1).
 */
export function defaultSearchName(f: SearchFilter, s: Snapshot, labels: string[] = DEFAULT_PRIORITY_LABELS): string {
  const text = f.query.trim();
  if (text) return text;
  const names = bySortKey(s.tags.filter((t) => f.tagIds.includes(t.id))).map((t) => t.title || 'Untitled');
  const context = contextTitle(f.contextId ?? null, s);
  if (context) names.push(context);
  names.push(...priorityNames(f, labels));
  return names.join(', ') || 'Search';
}

// ---------------------------------------------------------------------------
// Built-in filters (FR-9.3)
// ---------------------------------------------------------------------------

/** Open to-dos with a deadline, soonest first. */
export function deadlineTodos(s: Snapshot): Todo[] {
  return visibleTodos(s)
    .filter((t) => isOpen(t) && t.deadline !== null)
    .sort((a, b) => (a.deadline! === b.deadline! ? 0 : a.deadline! < b.deadline! ? -1 : 1));
}

// ---------------------------------------------------------------------------
// Quick Find (FR-9.1)
// ---------------------------------------------------------------------------

/** One Quick Find result. Lists come first and to-dos last. */
export type FindResult =
  | { kind: 'list'; list: BuiltInList; title: string }
  | { kind: 'filter'; filter: BuiltInFilter; title: string }
  | { kind: 'saved'; id: ID; title: string }
  | { kind: 'area'; id: ID; title: string }
  | { kind: 'project'; id: ID; title: string; logged: boolean }
  | { kind: 'tag'; id: ID; title: string }
  | { kind: 'priority'; priority: PriorityChoice; title: string; count: number }
  | { kind: 'todo'; todo: Todo; logged: boolean }
  | { kind: 'move-completed'; title: string; waiting: WaitingItems }
  | { kind: 'note'; date: LocalDate; title: string; line: string }
  | { kind: 'search'; query: string };

/** Title of the Move Completed Items command (FR-12.2). */
const MOVE_TO_COMPLETED_TITLE = 'Move Completed Items';

/** The most to-dos Quick Find lists; the rest are on the full results page. */
const FIND_TODO_LIMIT = 30;

/** The most daily notes Quick Find lists, newest first. */
const FIND_NOTE_LIMIT = 10;

/** A day's note as Quick Find searches it (FR-24.5). */
export interface FindNote {
  date: LocalDate;
  text: string;
}

/**
 * The priorities whose name holds every word (FR-15.1): "priority" with the
 * user's label or P1 to P5, and "no priority" or "priority none" for none.
 * Each opens a search for its open tasks, counted.
 */
function findPriorities(s: Snapshot, words: string[], labels: string[]): FindResult[] {
  return PRIORITY_CHOICES.flatMap((p) => {
    const label = priorityChoiceLabel(p, labels);
    const names = p === 0 ? ['no priority', 'priority none'] : [`priority ${label}`, `priority p${p}`];
    if (!names.some((n) => hasAll(fold(n), words))) return [];
    const count = openMatchCount(s, { query: '', tagIds: [], priorities: [p] });
    return [{ kind: 'priority' as const, priority: p, title: `Priority: ${label}`, count }];
  });
}

/** The daily notes holding every word, newest first, each with its first matching line. */
function findNotes(notes: Iterable<FindNote>, words: string[]): FindResult[] {
  return [...notes]
    .filter((n) => n.text && hasAll(fold(n.text), words))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, FIND_NOTE_LIMIT)
    .map((n) => {
      const lines = n.text.split('\n').map((l) => l.replace(/^\s*[-*+]\s+/, '').trim());
      const line = lines.find((l) => words.some((w) => fold(l).includes(w))) ?? lines[0];
      return { kind: 'note', date: n.date, title: `Daily note · ${formatWeekdayDate(n.date)}`, line };
    });
}

/**
 * Quick Find results for `query`: the Move Completed Items command (when
 * `waiting`, the current view's waiting items, is not empty), lists, built-in
 * filters, saved searches,
 * areas, projects and tags whose name matches, the priorities named (with
 * `priorityLabels`, FR-15.1), then matching to-dos (open
 * first, logged last), then the daily notes holding every word (`notes`,
 * FR-24.5), then a row that opens the full results page.
 * `listTitles` gives the built-in lists' display names.
 */
export function quickFind(
  s: Snapshot,
  query: string,
  listTitles: Record<BuiltInList, string>,
  waiting: WaitingItems = { todos: [], projects: [] },
  notes: Iterable<FindNote> = [],
  priorityLabels: string[] = DEFAULT_PRIORITY_LABELS,
): FindResult[] {
  const words = queryWords(query);
  if (!words.length) return [];
  const named = (title: string) => hasAll(fold(title), words);
  const results: FindResult[] = [];

  // The Move Completed Items command, when the current view has items waiting.
  if ((waiting.todos.length || waiting.projects.length) && named(MOVE_TO_COMPLETED_TITLE)) {
    results.push({ kind: 'move-completed', title: MOVE_TO_COMPLETED_TITLE, waiting });
  }

  for (const [list, title] of Object.entries(listTitles) as [BuiltInList, string][]) {
    if (named(title)) results.push({ kind: 'list', list, title });
  }
  for (const [filter, title] of Object.entries(FILTER_TITLES) as [BuiltInFilter, string][]) {
    if (named(title)) results.push({ kind: 'filter', filter, title });
  }
  for (const x of savedSearchesInOrder(s)) if (named(x.title)) results.push({ kind: 'saved', id: x.id, title: x.title });
  for (const a of bySortKey(s.areas)) if (named(a.title)) results.push({ kind: 'area', id: a.id, title: a.title });
  // Open projects first, then logged ones.
  const projects = [...bySortKey(s.projects.filter(isOpen)), ...bySortKey(s.projects.filter(isClosed))];
  for (const p of projects.filter((x) => named(x.title))) {
    results.push({ kind: 'project', id: p.id, title: p.title, logged: isClosed(p) });
  }
  for (const t of bySortKey(s.tags)) if (named(t.title)) results.push({ kind: 'tag', id: t.id, title: t.title });
  results.push(...findPriorities(s, words, priorityLabels));

  const { open, logged } = searchTodos(s, { query, tagIds: [] });
  const todos = [
    ...open.map((todo) => ({ kind: 'todo' as const, todo, logged: false })),
    ...logged.map((todo) => ({ kind: 'todo' as const, todo, logged: true })),
  ];
  results.push(...todos.slice(0, FIND_TODO_LIMIT));
  results.push(...findNotes(notes, words));
  results.push({ kind: 'search', query: query.trim() });
  return results;
}
