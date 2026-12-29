/**
 * Settings › Questions, Problems, Suggestions? (FR-25.3): the email the page
 * writes for the user to send from their own mail app. The app sends nothing
 * itself: it opens a mailto: link, which the user reads and sends.
 *
 * These are the pure parts: checking the fields, and the email's text and link.
 */
import { SOURCE_NAMES, problemText, type Problem } from './problems';

/** Where the email goes. tests/website.test.ts checks the website names the same address. */
export const CONTACT_EMAIL = 'cyberadvisor@icloud.com';
/** The most characters of Details: some mail apps cut off a longer prefilled email. */
export const DETAILS_CHARS = 2000;
/** The most characters of a problem's details filled in by Report it, leaving room in Details for the user's own words. */
export const PROBLEM_CHARS = 1200;
/** The most characters of Details' first line used in the subject. */
export const SUBJECT_CHARS = 60;
/** The email's first line: a mailto: link can't carry files. */
export const ATTACH_NOTE = '(Please attach any relevant screenshots or files before you send this.)';

export const CONTACT_TYPES = ['Question', 'Problem', 'Suggestion'] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

/** The page's fields; `type` is empty until chosen. */
export interface ContactFields {
  name: string;
  email: string;
  type: ContactType | '';
  details: string;
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>;

/** An email ready to open or copy. */
export interface ContactMessage {
  subject: string;
  body: string;
}

/** What's missing or wrong, by field; empty when the email can be written. */
export function contactErrors(f: ContactFields): ContactErrors {
  const errors: ContactErrors = {};
  if (!f.name.trim()) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) errors.email = 'Enter an email address, like name@example.com.';
  if (!f.type) errors.type = 'Choose Question, Problem or Suggestion.';
  const length = f.details.trim().length;
  if (!length) errors.details = 'Enter the details.';
  else if (length > DETAILS_CHARS) {
    errors.details = `Shorten the details by ${(length - DETAILS_CHARS).toLocaleString('en-US')} characters, or put the rest in a file and attach it to the email.`;
  }
  return errors;
}

/** The email for fields that passed `contactErrors`, with the app's version. */
export function contactMessage(f: ContactFields, version: string): ContactMessage {
  const details = f.details.trim();
  return {
    subject: `My Tasks ${f.type}: ${cut(details.split('\n')[0].trim(), SUBJECT_CHARS)}`,
    body: [
      ATTACH_NOTE,
      '',
      details,
      '',
      `Name: ${f.name.trim()}`,
      `Contact email: ${f.email.trim()}`,
      `Type: ${f.type}`,
      `Version: My Tasks ${version}`,
    ].join('\n'),
  };
}

/** The link that opens the email in the user's mail app. */
export function mailtoUrl(m: ContactMessage): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encode(m.subject)}&body=${encode(m.body.replace(/\r?\n/g, '\r\n'))}`;
}

/** The email as text, for Copy Message. */
export function messageText(m: ContactMessage): string {
  return `To: ${CONTACT_EMAIL}\nSubject: ${m.subject}\n\n${m.body}`;
}

/** A logged problem and the browser, as Report it fills them in; nothing from the user's tasks. */
export function problemDetails(p: Problem, browser: string): string {
  return `${cut(problemText(p), PROBLEM_CHARS)}\nBrowser: ${browser}`;
}

/** The email for a problem that stops the app opening, so the page can't be used. */
export function problemMessage(p: Problem, browser: string): ContactMessage {
  return {
    subject: `My Tasks Problem: ${cut(p.message || SOURCE_NAMES[p.where], SUBJECT_CHARS)}`,
    body: [ATTACH_NOTE, '', 'What I was doing: ', '', problemDetails(p, browser)].join('\n'),
  };
}

/** At most `max` characters, never splitting an emoji. */
function cut(text: string, max: number): string {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : text;
}

/** Percent-encoded; half an emoji, which encodeURIComponent refuses, becomes the replacement character. */
function encode(text: string): string {
  return encodeURIComponent(text.replace(/\p{Surrogate}/gu, '\uFFFD'));
}
