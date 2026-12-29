/**
 * Settings › Questions, Problems, Suggestions? (FR-25.3): the fields' checks,
 * the email and its link, and Report it filling the page in.
 */
import { describe, expect, it } from 'vitest';
import {
  ATTACH_NOTE,
  CONTACT_EMAIL,
  DETAILS_CHARS,
  contactErrors,
  contactMessage,
  mailtoUrl,
  messageText,
  problemMessage,
  type ContactFields,
} from '../src/lib/model/contact';
import { MESSAGE_CHARS, type Problem } from '../src/lib/model/problems';
import { contact, fillProblem } from '../src/lib/state/contact.svelte';

const fields: ContactFields = { name: ' Alex & Co ', email: 'alex@example.com', type: 'Problem', details: 'Ticks + dates = 100% wrong?\nOn iPhone only 🙂' };
const problem: Problem = { at: Date.UTC(2026, 11, 5, 15, 40), version: 'v1.25.0 (abc1234)', where: 'rules', message: 'TypeError: x is undefined', stack: 'at sweepRules' };

/** The subject and body a mail app reads from the link. */
function opened(url: string) {
  const [to, query] = url.slice('mailto:'.length).split('?');
  const part = (name: string) => decodeURIComponent(query.split('&').find((p) => p.startsWith(`${name}=`))!.slice(name.length + 1));
  return { to, subject: part('subject'), body: part('body') };
}

describe('the contact page', () => {
  it('requires every field, a possible address, and details a mail app can take', () => {
    expect(contactErrors(fields)).toEqual({});
    expect(Object.keys(contactErrors({ name: ' ', email: '', type: '', details: '\n' }))).toEqual(['name', 'email', 'type', 'details']);
    for (const email of ['alex', 'alex@example', 'a b@example.com', '@example.com']) expect(contactErrors({ ...fields, email }).email, email).toBeDefined();
    expect(contactErrors({ ...fields, details: 'x'.repeat(DETAILS_CHARS) })).toEqual({});
    expect(contactErrors({ ...fields, details: 'x'.repeat(DETAILS_CHARS + 5) }).details).toContain('by 5 characters');
  });

  it('writes the email, whose link keeps every character', () => {
    const m = contactMessage(fields, 'v1.32.0 (abc1234)');
    const mail = opened(mailtoUrl(m));
    expect(mail.to).toBe(CONTACT_EMAIL);
    expect(mail.subject).toBe('My Tasks Problem: Ticks + dates = 100% wrong?');
    expect(mail.body.split('\r\n')).toEqual([
      ATTACH_NOTE, '', 'Ticks + dates = 100% wrong?', 'On iPhone only 🙂', '',
      'Name: Alex & Co', 'Contact email: alex@example.com', 'Type: Problem', 'Version: My Tasks v1.32.0 (abc1234)',
    ]);
    expect(messageText(m)).toContain(`To: ${CONTACT_EMAIL}\nSubject: My Tasks Problem`);
    // Half an emoji would make encodeURIComponent throw.
    expect(() => mailtoUrl(contactMessage({ ...fields, details: 'cut \ud83d' }, 'v1'))).not.toThrow();
  });

  it('fills in a problem after what is typed, once, leaving room for more', () => {
    Object.assign(contact, { name: 'Alex', email: '', type: 'Question', details: 'My words' });
    fillProblem(problem, 'Safari 26');
    fillProblem(problem, 'Safari 26');
    expect(contact.name).toBe('Alex');
    expect(contact.type).toBe('Problem');
    expect(contact.details).toMatch(/^My words\n\nWhat failed: The daily check[\s\S]*at sweepRules\nBrowser: Safari 26$/);
    contact.details = '';
    fillProblem({ ...problem, message: 'x'.repeat(MESSAGE_CHARS), stack: 'y'.repeat(5000) }, 'Safari 26');
    expect(contact.details.length).toBeLessThan(DETAILS_CHARS - 500);
  });

  it('writes the email itself when the app cannot open', () => {
    const mail = opened(mailtoUrl(problemMessage(problem, 'Safari 26')));
    expect(mail.subject).toBe('My Tasks Problem: TypeError: x is undefined');
    expect(mail.body).toContain('Browser: Safari 26');
  });
});
