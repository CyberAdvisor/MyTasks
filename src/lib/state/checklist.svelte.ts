/**
 * Checklist helpers for the Checklist component (FR-7.1, FR-7.2): the row
 * it shows and the stored order after a drag. The component writes changes
 * to the stored checklist through the repo.
 */
import type { ID } from '../model/types';

/** The fields of a checklist item the component shows. */
export interface ChecklistRow {
  id: ID;
  title: string;
  completed: boolean;
}

/**
 * The stored order after dragging `id` to where `shown` (the items as
 * displayed) has it: just after the nearest item shown before it, or, when
 * there is none, just before the nearest item shown after it; the others
 * keep their stored order. With checked items shown at the bottom (FR-7.5),
 * `together` limits those neighbours to items shown in the same part
 * (checked or not), so the drop shows where it was made.
 */
export function droppedOrder(
  stored: readonly ID[],
  shown: readonly ID[],
  id: ID,
  together: (other: ID) => boolean = () => true,
): ID[] {
  const i = shown.indexOf(id);
  if (i < 0) return [...stored];
  const rest = stored.filter((x) => x !== id);
  const before = shown.slice(0, i).reverse().find(together);
  const after = shown.slice(i + 1).find(together);
  if (before !== undefined) rest.splice(rest.indexOf(before) + 1, 0, id);
  else if (after !== undefined) rest.splice(rest.indexOf(after), 0, id);
  else return [...stored];
  return rest;
}
