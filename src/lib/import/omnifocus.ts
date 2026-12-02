/**
 * OmniFocus's plain-text export (FR-12.17): recognise it by its lines and
 * turn it into the rows of Import's own format (FR-12.9), so the same
 * checks, preview and single undo step apply (FR-12.6).
 *
 * The export (File › Export… › Plain Text) is one line per item, indented
 * with tabs: `- Title @due(2026-12-10 17:00) @tags(A, A : Child)`. Every
 * item carries `@parallel(…)` and `@autodone(…)`; any other line is the
 * note of the item above, indented one level deeper.
 * Folders aren't written, and an on-hold project is written with no marker
 * and without its tasks. What becomes what:
 *
 * - a top-level item is a project, with no area; its `@due` is its deadline
 * - an item directly in a project is a task; one with open items under it
 *   (an action group) is a heading, its tasks under it, and its own note,
 *   dates and tags kept as text in its first task's notes
 * - deeper items are tasks of their own under the same heading, with
 *   "Sub-task of: <parent>" in their notes
 * - `@planned`, else `@defer`, is the start date (the other kept as text);
 *   `@due` is the deadline; times of day are dropped
 * - `@tags(A, A : Child)` are tags (`A/Child`); `@flagged` adds the tag
 *   Flagged; `@parallel(false)` on a project adds the tag Sequential;
 *   `@context` (the first tag again) is ignored
 * - `@repeat-rule` (an RRULE) is the repeat, `@repeat-method` choosing
 *   regularly (`fixed`) or after completion; a rule My Tasks can't follow,
 *   and a project's repeat, are kept as text ("OmniFocus repeat: …")
 * - `@estimate` is kept as text; `@done` and `@dropped` items are left out,
 *   with everything under them, and counted
 */
import type { RepeatColumns } from './todoistDates';
import { daysBetween } from '../model/dates';
import type { LocalDate } from '../model/types';

/** The columns written for Import's own format, in this order. */
const OUT = [
  'type', 'id', 'parent_id', 'title', 'notes', 'tags', 'start', 'start_date', 'deadline',
  'repeat', 'repeat_every', 'repeat_unit', 'repeat_weekdays', 'repeat_month_day', 'repeat_month', 'repeat_first',
  'repeat_ends_after', 'repeat_ends_on', 'repeat_deadline', 'repeat_start_early',
] as const;
type OutRow = Partial<Record<(typeof OUT)[number], string>>;

/** The tag given to flagged items, and to sequential projects. */
export const FLAGGED_TAG = 'Flagged';
export const SEQUENTIAL_TAG = 'Sequential';

/** The converted table, and what the preview says about it. */
export interface OmniFocusConversion {
  table: string[][];
  /** The projects made, in the file's order. */
  projects: string[];
  /** Completed and dropped items left out, with the items under them. */
  leftOut: number;
  /** Items whose date or repeat couldn't be read (their text is in the notes). */
  unreadable: number;
  /** Whether any project was given the Sequential tag. */
  sequential: boolean;
}

/** One item of the file: its depth, title, marks, note and the items under it. */
interface Item {
  depth: number;
  title: string;
  marks: Map<string, string>;
  note: string[];
  children: Item[];
}

const ITEM = /^(\t*)- (.*)$/;
/** Every item carries this mark, so a note's own "- " lines (a bulleted note) stay note lines. */
const PARALLEL = /\s@parallel\((true|false)\)/;
/** A mark at the end of a line: ` @name` or ` @name(value)`. */
const MARK = /\s@([a-z][a-z-]*)(?:\(([^()]*)\))?$/i;

/**
 * Is this text an OmniFocus plain-text export? Its first line is a
 * top-level `- ` item, and an item somewhere carries OmniFocus's own
 * `@parallel(…)` and `@autodone(…)` marks, which no CSV row has.
 */
export function isOmniFocusExport(text: string): boolean {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  const first = lines.find((l) => l.trim());
  return !!first && first.startsWith('- ') && lines.some((l) => ITEM.test(l) && PARALLEL.test(l) && /\s@autodone\(/.test(l));
}

/** "Title @a(1) @b" → title "Title", marks {a: "1", b: ""}. */
export function splitMarks(text: string): { title: string; marks: Map<string, string> } {
  const marks = new Map<string, string>();
  let rest = text.trimEnd();
  for (let m = MARK.exec(rest); m; m = MARK.exec(rest)) {
    marks.set(m[1].toLowerCase(), (m[2] ?? '').trim());
    rest = rest.slice(0, m.index).trimEnd();
  }
  return { title: rest.trim(), marks };
}

/** The file's items, as a tree of top-level items. */
function readItems(text: string): Item[] {
  const top: Item[] = [];
  const stack: Item[] = [];
  for (const line of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const m = ITEM.exec(line);
    if (m && PARALLEL.test(m[2])) {
      const depth = m[1].length;
      const item: Item = { depth, ...splitMarks(m[2]), note: [], children: [] };
      stack.length = Math.min(stack.length, depth);
      // A line indented deeper than any open item hangs on the deepest one.
      (stack.length ? stack[stack.length - 1].children : top).push(item);
      stack.push(item);
    } else if (stack.length) {
      const owner = stack[stack.length - 1];
      owner.note.push(line.replace(/^\t*/, ''));
    }
  }
  const tidy = (item: Item) => {
    while (item.note.length && !item.note[item.note.length - 1].trim()) item.note.pop();
    item.children.forEach(tidy);
  };
  top.forEach(tidy);
  return top;
}

/** "2026-12-10 17:00" → "2026-12-10"; anything else → null. */
export function readDay(value: string | undefined): LocalDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?$/.exec((value ?? '').trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? (`${m[1]}-${m[2]}-${m[3]}` as LocalDate) : null;
}

/** "A, A : Child" → ["A", "A/Child"]: Import reads "/" as nesting and ";" as a separator. */
export function readTags(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((path) =>
      path
        .split(' : ')
        .map((name) => name.replace(/[/;]/g, '-').trim())
        .filter(Boolean)
        .join('/'),
    )
    .filter(Boolean);
}

const FREQ: Record<string, RepeatColumns['repeat_unit']> = { DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' };
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const DAY_NAME = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTH_NAME = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const ORDINAL: Record<string, string> = { '1': '1st', '2': '2nd', '3': '3rd', '4': '4th', '5': '5th', '-1': 'last' };

type RepeatOut = Omit<RepeatColumns, 'repeat_first'> & { repeat_ends_after: string };

/**
 * An RRULE and OmniFocus's repeat method as Import's repeat columns, or
 * null when My Tasks can't follow it. A repeat counted from completion
 * keeps only its frequency and interval, as My Tasks' does.
 */
export function readRepeat(rule: string, method: string | undefined): RepeatOut | null {
  const parts = new Map<string, string>();
  for (const part of rule.replace(/^RRULE:/i, '').split(';')) {
    const [k, v] = part.split('=');
    if (!k || v === undefined) return null;
    parts.set(k.trim().toUpperCase(), v.trim().toUpperCase());
  }
  const unit = FREQ[parts.get('FREQ') ?? ''];
  if (!unit) return null;
  const interval = parts.get('INTERVAL') ?? '1';
  if (!/^[1-9]\d*$/.test(interval)) return null;
  const afterCompletion = !!method && method !== 'fixed';
  const out: RepeatOut = {
    repeat: afterCompletion ? 'after_completion' : 'regularly',
    repeat_every: interval,
    repeat_unit: unit,
    repeat_weekdays: '',
    repeat_month_day: '',
    repeat_month: '',
    repeat_ends_on: '',
    repeat_ends_after: '',
  };
  const known = new Set(['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'COUNT', 'UNTIL', 'WKST']);
  if ([...parts.keys()].some((k) => !known.has(k))) return null;
  if (afterCompletion) return out;

  const byDay = parts.get('BYDAY');
  if (byDay && unit === 'week') {
    const days = byDay.split(',').map((d) => BYDAY.indexOf(d));
    if (days.some((d) => d < 0)) return null;
    out.repeat_weekdays = days.map((d) => DAY_NAME[d]).join(';');
  } else if (byDay && (unit === 'month' || unit === 'year')) {
    const m = /^(-?\d)(SU|MO|TU|WE|TH|FR|SA)$/.exec(byDay);
    if (!m || !ORDINAL[m[1]]) return null;
    out.repeat_month_day = `${ORDINAL[m[1]]} ${DAY_NAME[BYDAY.indexOf(m[2])]}`;
  } else if (byDay) return null;

  const byMonthDay = parts.get('BYMONTHDAY');
  if (byMonthDay) {
    if (byDay || (unit !== 'month' && unit !== 'year')) return null;
    if (byMonthDay === '-1') out.repeat_month_day = 'last';
    else if (/^([1-9]|[12]\d|3[01])$/.test(byMonthDay)) out.repeat_month_day = byMonthDay;
    else return null;
  }
  const byMonth = parts.get('BYMONTH');
  if (byMonth) {
    const m = Number(byMonth);
    if (unit !== 'year' || !(m >= 1 && m <= 12) || !out.repeat_month_day) return null;
    out.repeat_month = MONTH_NAME[m - 1];
  }
  const count = parts.get('COUNT');
  const until = parts.get('UNTIL');
  if (count && until) return null;
  if (count) {
    if (!/^[1-9]\d*$/.test(count)) return null;
    out.repeat_ends_after = count;
  }
  if (until) {
    const m = /^(\d{4})(\d{2})(\d{2})/.exec(until);
    if (!m) return null;
    out.repeat_ends_on = `${m[1]}-${m[2]}-${m[3]}`;
  }
  return out;
}

/** The project's or task's dates, tags and extra notes from its marks. */
function datesAndTags(item: Item, isProject: boolean, notes: string[]): { row: OutRow; missed: boolean } {
  const row: OutRow = {};
  let missed = false;
  const day = (name: string, label: string): LocalDate | null => {
    const value = item.marks.get(name);
    if (value === undefined || value === '') return null;
    const d = readDay(value);
    if (!d) {
      notes.push(`OmniFocus ${label}: ${value}`);
      missed = true;
    }
    return d;
  };
  const planned = day('planned', 'planned date');
  const defer = day('defer', 'defer date');
  const due = day('due', 'due date');
  const start = planned ?? defer;
  if (planned && defer) notes.push(`OmniFocus defer date: ${defer}`);

  const tags = readTags(item.marks.get('tags'));
  if (item.marks.has('flagged')) tags.push(FLAGGED_TAG);
  if (isProject && item.marks.get('parallel') === 'false') tags.push(SEQUENTIAL_TAG);
  row.tags = [...new Set(tags)].join('; ');

  const estimate = item.marks.get('estimate');
  if (estimate) notes.push(`OmniFocus estimate: ${estimate}`);

  const rule = item.marks.get('repeat-rule');
  const repeat = rule && !isProject ? readRepeat(rule, item.marks.get('repeat-method')) : null;
  if (rule && !repeat) {
    notes.push(`OmniFocus repeat: ${rule}`);
    if (!isProject) missed = true;
  }
  if (repeat) {
    // Copies take their dates from the rule: the first on the due date, a deadline on each, starting as early as the defer date was.
    const first = due ?? start;
    Object.assign(row, repeat, { repeat_first: first ?? '' });
    if (due) {
      row.repeat_deadline = 'yes';
      if (start && start < due) row.repeat_start_early = String(daysBetween(start, due));
    }
  } else {
    if (start) Object.assign(row, { start: 'date', start_date: start });
    if (due) row.deadline = due;
  }
  return { row, missed };
}

/** Is this item, or anything under it, still open? */
const closed = (item: Item) => item.marks.has('done') || item.marks.has('dropped');
const countAll = (item: Item): number => 1 + item.children.reduce((n, c) => n + countAll(c), 0);

/** Turn an OmniFocus plain-text export into Import's own table. */
export function convertOmniFocus(text: string): OmniFocusConversion {
  const rows: OutRow[] = [];
  const projects: string[] = [];
  let leftOut = 0;
  let unreadable = 0;
  let sequential = false;
  let n = 0;

  /** Keep the open items, counting the closed ones (with what's under them) as left out. */
  const open = (items: Item[]) =>
    items.filter((i) => {
      if (closed(i)) leftOut += countAll(i);
      return !closed(i);
    });

  const addTask = (item: Item, parentId: string, extra: string[]) => {
    const notes = [...extra];
    if (item.note.length) notes.unshift(item.note.join('\n'));
    const { row, missed } = datesAndTags(item, false, notes);
    if (missed) unreadable++;
    rows.push({ type: 'task', id: `t${++n}`, parent_id: parentId, title: item.title || 'Untitled', ...row, notes: notes.join('\n\n') });
  };

  /** A task and, after it, every open item under it, as tasks under the same heading or project. */
  const addTaskTree = (item: Item, parentId: string, extra: string[]) => {
    addTask(item, parentId, extra);
    for (const child of open(item.children)) addTaskTree(child, parentId, [`Sub-task of: ${item.title}`]);
  };

  for (const project of open(readItems(text))) {
    const id = `p${++n}`;
    const notes = project.note.length ? [project.note.join('\n')] : [];
    const { row, missed } = datesAndTags(project, true, notes);
    if (missed) unreadable++;
    if (row.tags?.split('; ').includes(SEQUENTIAL_TAG)) sequential = true;
    rows.push({ type: 'project', id, title: project.title || 'Untitled project', ...row, notes: notes.join('\n\n') });
    projects.push(project.title || 'Untitled project');

    for (const item of open(project.children)) {
      const children = open(item.children);
      if (!children.length) {
        addTask(item, id, []);
        continue;
      }
      // An action group: a heading, its own details kept in its first task's notes.
      const headingId = `h${++n}`;
      rows.push({ type: 'heading', id: headingId, parent_id: id, title: item.title || 'Untitled group' });
      const group: string[] = [];
      if (item.note.length) group.push(`Group note: ${item.note.join('\n')}`);
      for (const [mark, label] of [['planned', 'planned date'], ['defer', 'defer date'], ['due', 'due date']] as const) {
        const v = item.marks.get(mark);
        if (v) group.push(`Group ${label}: ${readDay(v) ?? v}`);
      }
      const groupTags = readTags(item.marks.get('tags'));
      if (item.marks.has('flagged')) groupTags.push(FLAGGED_TAG);
      if (groupTags.length) group.push(`Group tags: ${groupTags.join(', ')}`);
      children.forEach((child, i) => addTaskTree(child, headingId, i === 0 ? group : []));
    }
  }

  return { table: [[...OUT], ...rows.map((r) => OUT.map((c) => r[c] ?? ''))], projects, leftOut, unreadable, sequential };
}
