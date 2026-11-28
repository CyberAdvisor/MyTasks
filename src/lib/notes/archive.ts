/**
 * Archiving daily notes (FR-24.6): notes for days more than a number of days
 * ago are saved to a Markdown file, then cleared on every device (tombstones),
 * so the gist's notes file stays under its 5 MB. As for tasks' Archive
 * (FR-12.11), each run writes a new dated file, since a web app can't append
 * to a file the user keeps.
 *
 * The age is counted from today against each note's own day, so a note
 * written ahead, for a later day, is never archived until that day is past.
 *
 * Pure functions, no storage access (archiveNotes in store.ts removes them).
 */
import { LOCALE, parseLocalDate } from '../model/dates';
import { gistFileName, type GistLabel } from '../model/settings';
import type { LocalDate } from '../model/types';
import { asBullets, type DayNote } from './model';

/** The notes to archive: those written for days before `before`, oldest first. */
export function selectNotes(notes: DayNote[], before: LocalDate): DayNote[] {
  return notes.filter((n) => !n.deletedAt && n.date < before).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** "1 daily note", "12 daily notes". */
export function notesCount(n: number): string {
  return `${n} daily note${n === 1 ? '' : 's'}`;
}

/** The archive file's name, from the gist's name and the day: My Tasks Work notes archive 2026-11-28.md. */
export function notesArchiveFileName(day: LocalDate, gist: GistLabel): string {
  return `My Tasks ${gistFileName(gist)} notes archive ${day}.md`;
}

/** "Tuesday, November 24, 2026". */
function dayHeading(d: LocalDate): string {
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(parseLocalDate(d));
}

/** The notes as Markdown: a title, then a heading for each day with its bullets. */
export function notesMarkdown(notes: DayNote[]): string {
  const days = notes.map((n) => `## ${dayHeading(n.date)}\n\n${asBullets(n.text)}\n`);
  return ['# My Tasks daily notes\n', ...days].join('\n');
}
