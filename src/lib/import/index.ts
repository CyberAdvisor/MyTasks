/**
 * Import (FR-12.6): read a CSV file in the template's format (FR-12.9),
 * one or more Todoist exports (FR-12.13) or an OmniFocus plain-text export
 * (FR-12.17), preview what it adds, then add it.
 * The preview's plan is built against what the device holds now; the import
 * builds it again inside its transaction, so a sync in between can't make
 * it stale.
 */
import * as repo from '../db/repo';
import { nowIso, uuidv7 } from '../model/ids';
import { today } from '../model/dates';
import { MAX_FILE_CHARS } from '../sync/crypto';
import { failureKind } from '../db/failures';
import { problems } from '../state/problems.svelte';
import { CsvError, parseCsv } from './csv';
import { ImportError, readRows, type ImportRow } from './rows';
import { buildPlan, planCounts, planMatches, type ImportPlan } from './plan';
import { convertTodoist, isTodoistExport } from './todoist';
import { convertOmniFocus, isOmniFocusExport } from './omnifocus';

export { planCounts, planMatches };

/** A picked file: its name and its text. */
export interface PickedFile {
  name: string;
  text: string;
}

/** A checked file (or files) waiting for the preview's Import. */
export interface PreparedImport {
  rows: ImportRow[];
  plan: ImportPlan;
  /** The file's name, or "3 files". */
  name: string;
  /** Set when the files were Todoist exports: the projects they make, and the tasks whose dates couldn't be read. */
  todoist: { projects: string[]; unreadable: number } | null;
  /** Set when the file was an OmniFocus export: the projects it makes, what was left out and what couldn't be read. */
  omnifocus: { projects: string[]; leftOut: number; unreadable: number; sequential: boolean } | null;
}

/**
 * The most an import may read, all picked files together: the gist's own
 * limit. A CSV holds a task in far fewer characters than the gist does, so
 * anything larger couldn't fit under the task limit anyway; refusing it from
 * `File.size`, before reading, keeps a mistaken pick from freezing the tab.
 */
export const MAX_IMPORT_BYTES = MAX_FILE_CHARS;

/** Refuse picked files larger together than MAX_IMPORT_BYTES. Throws an ImportError. */
export function checkImportSize(files: readonly { size: number }[]): void {
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_IMPORT_BYTES) throw new ImportError(null, files.length === 1 ? 'This file is too large to import.' : 'These files are too large to import together.');
}

/** Check the picked files completely and build their preview. Throws with a message to show. */
export async function prepareImport(files: PickedFile[]): Promise<PreparedImport> {
  if (!files.length) throw new ImportError(null, 'No file was picked.');
  const ref = today();
  if (files.some((f) => isOmniFocusExport(f.text))) {
    if (files.length > 1) throw new ImportError(null, 'An OmniFocus export is imported on its own. Pick just that file.');
    const { table, projects, leftOut, unreadable, sequential } = convertOmniFocus(files[0].text);
    if (!projects.length) throw new ImportError(null, 'This OmniFocus export has no open projects to import.');
    const rows = readRows(table);
    const plan = buildPlan(rows, await repo.importExisting(), ref, nowIso(), uuidv7);
    return { rows, plan, name: files[0].name, todoist: null, omnifocus: { projects, leftOut, unreadable, sequential } };
  }
  const tables = files.map((f) => ({ name: f.name, table: parseCsv(f.text) }));
  const todoist = tables.every((t) => isTodoistExport(t.table));
  if (!todoist && tables.length > 1)
    throw new ImportError(null, 'Several files can be imported together only when they’re all Todoist exports. Pick one file in My Tasks’ format at a time.');

  const converted = todoist ? convertTodoist(tables, ref) : null;
  const rows = readRows(converted ? converted.table : tables[0].table);
  const plan = buildPlan(rows, await repo.importExisting(), ref, nowIso(), uuidv7);
  return {
    rows,
    plan,
    name: files.length === 1 ? files[0].name : `${files.length} files`,
    todoist: converted && { projects: converted.projects, unreadable: converted.unreadable },
    omnifocus: null,
  };
}

/**
 * The message for a file that can't be imported. A failure on this device
 * (1.28.0) isn't blamed on the file: full storage says so, and a database
 * failure says to reload and is logged for Report it.
 */
export function importProblem(e: unknown): string {
  if (e instanceof ImportError || e instanceof CsvError) return `${e.message} Nothing was imported.`;
  const kind = failureKind(e);
  if (kind === 'storageFull') return 'This device has no room left, so nothing was imported. Free up space on this device, then import again.';
  if (kind === 'database') {
    problems.record('error', e);
    return 'The import couldn’t be saved on this device, so nothing was imported. Reload My Tasks and try again. If it keeps happening, open Something went wrong at the bottom of the sidebar and use Report it.';
  }
  return 'This file couldn’t be read. Nothing was imported.';
}
