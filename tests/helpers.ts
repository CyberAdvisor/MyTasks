/** Shared test helpers. */
import { db } from '../src/lib/db/database';
import * as repo from '../src/lib/db/repo';
import { uuidv7 } from '../src/lib/model/ids';
import type { Snapshot } from '../src/lib/model/lists';
import type { ID, LocalDate, Priority, Project, Todo } from '../src/lib/model/types';

/** Load the current database contents the way the app does. */
export async function snap(): Promise<Snapshot> {
  const [areas, projects, headings, todos, tags, contexts, checklistItems, savedSearches] = await Promise.all([
    db.areas.toArray(),
    db.projects.toArray(),
    db.headings.toArray(),
    db.todos.toArray(),
    db.tags.toArray(),
    db.contexts.toArray(),
    db.checklistItems.toArray(),
    db.savedSearches.toArray(),
  ]);
  return {
    areas: areas.filter((a) => !a.deletedAt),
    projects: projects.filter((p) => !p.deletedAt),
    headings: headings.filter((h) => !h.deletedAt),
    todos: todos.filter((t) => !t.deletedAt),
    tags: tags.filter((t) => !t.deletedAt),
    contexts: contexts.filter((c) => !c.deletedAt),
    checklistItems: checklistItems.filter((c) => !c.deletedAt),
    savedSearches: savedSearches.filter((x) => !x.deletedAt),
  };
}

/** An empty snapshot with the given overrides. */
export function snapshotOf(over: Partial<Snapshot> = {}): Snapshot {
  return { areas: [], projects: [], headings: [], todos: [], tags: [], contexts: [], checklistItems: [], savedSearches: [], ...over };
}

/** Build a to-do with sensible defaults for list-rule tests. */
export function todo(over: Partial<Todo> = {}): Todo {
  return {
    id: uuidv7(),
    createdAt: '',
    modifiedAt: '',
    deletedAt: null,
    sortKey: 'a0',
    title: 't',
    notes: '',
    status: 'open',
    start: 'unscheduled',
    startDate: null,
    todaySortKey: null,
    deadline: null,
    reminder: null,
    priority: null,
    prioritySource: null,
    priorityBeforeAuto: null,
    tagIds: [],
    contextId: null,
    areaId: null,
    projectId: null,
    headingId: null,
    completedAt: null,
    loggedAt: null,
    trashedAt: null,
    releasedBy: null,
    releasedFrom: null,
    repeat: null,
    repeatOf: null,
    ...over,
  };
}

/** Build a project with sensible defaults. */
export function project(over: Partial<Project> = {}): Project {
  return {
    id: uuidv7(),
    createdAt: '',
    modifiedAt: '',
    deletedAt: null,
    sortKey: 'a0',
    title: 'p',
    notes: '',
    status: 'open',
    start: 'unscheduled',
    startDate: null,
    deadline: null,
    tagIds: [],
    areaId: null,
    completedAt: null,
    loggedAt: null,
    trashedAt: null,
    sortByDate: false,
    repeat: null,
    repeatOf: null,
    ...over,
  };
}

/** A new task's placement and start, plus the fields a test sets on it at once. */
export interface TaskSetup extends repo.NewTodo {
  notes?: string;
  deadline?: LocalDate | null;
  reminder?: string | null;
  tagIds?: ID[];
  /** The user's own priority; omit for no choice. */
  priority?: Priority | null;
  contextId?: ID | null;
  checklist?: { title: string; completed: boolean }[];
}

/**
 * Create a task with `repo.createTodo`, then set each field given through
 * the repo's own setters, as a person would in its card.
 */
export async function makeTodo(opts: TaskSetup = {}): Promise<ID> {
  const { notes, deadline, reminder, tagIds, priority, contextId, checklist, ...start } = opts;
  const id = await repo.createTodo(start);
  if (notes !== undefined) await repo.updateTodoText(id, { notes });
  if (priority !== undefined) await repo.setPriority(id, priority);
  if (contextId !== undefined) await repo.setContext(id, contextId);
  for (const tagId of tagIds ?? []) await repo.toggleTag('todos', id, tagId, true);
  if (reminder !== undefined) await repo.setReminder(id, reminder);
  if (deadline !== undefined) await repo.setDeadline(id, deadline);
  if (checklist?.length) {
    const itemIds = await repo.addChecklistItems(id, checklist.map((c) => c.title));
    for (const [i, c] of checklist.entries()) if (c.completed) await repo.updateChecklistItem(itemIds[i], { completed: true });
  }
  return id;
}
