/**
 * What's typed in Settings › Questions, Problems, Suggestions? (FR-25.3),
 * kept while the app is open, so looking something up elsewhere in the app
 * doesn't lose it. Never stored or synced. See model/contact.ts.
 */
import { problemDetails, type ContactFields } from '../model/contact';
import type { Problem } from '../model/problems';

export const contact = $state<ContactFields>({ name: '', email: '', type: '', details: '' });

/** Report it: fill in a problem's details, after anything already typed. */
export function fillProblem(p: Problem, browser: string): void {
  const text = problemDetails(p, browser);
  contact.type = 'Problem';
  if (contact.details.includes(text)) return;
  contact.details = `${contact.details.trim()}\n\n${text}`;
}
