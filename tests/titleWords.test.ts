/**
 * Natural-language entry (FR-1.12): what readTitle reads from a title, what
 * it leaves as text, and the part of a changed title that is new.
 */
import { describe, expect, it } from 'vitest';
import { readTitle, shiftKept, typedPart, type TitleContext } from '../src/lib/model/titleWords';

// Friday, November 27, 2026, 8:00 AM.
const ctx = (over: Partial<TitleContext> = {}): TitleContext => ({
  ref: '2026-11-27',
  now: new Date(2026, 10, 27, 8, 0),
  tags: [
    { id: 'errand', title: 'Errand', path: 'Errand' },
    { id: 'garden', title: 'Garden', path: 'Home/Garden' },
  ],
  contexts: [
    { id: 'home', title: 'Home' },
    { id: 'low', title: 'Low energy' },
  ],
  projects: [
    { id: 'gardenp', title: 'Garden', template: false },
    { id: 'kitchen', title: 'Kitchen Remodel', template: false },
    { id: 'review', title: 'Weekly Review', template: true },
    { id: 'review2', title: 'Weekly Review', template: false },
    { id: 'chores', title: 'Chores', template: true },
  ],
  remindersOn: true,
  template: false,
  deadline: null,
  startDate: null,
  ...over,
});

describe('readTitle', () => {
  it.each([
    ['Call the dentist tomorrow', 'Call the dentist', { startDate: '2026-11-28' }],
    ['Call the dentist today', 'Call the dentist', { startDate: '2026-11-27' }],
    ['Pay rent next fri', 'Pay rent', { startDate: '2026-12-04' }],
    ['Pay rent friday', 'Pay rent', { startDate: '2026-12-04' }],
    ['Book flights in 3 days', 'Book flights', { startDate: '2026-11-30' }],
    ['Book flights jan 12', 'Book flights', { startDate: '2027-01-12' }],
    ['Book flights may 4', 'Book flights', { startDate: '2027-05-04' }],
    ['Book flights on May 4th to Rome', 'Book flights to Rome', { startDate: '2027-05-04' }],
    ['File taxes by march 3', 'File taxes', { deadline: '2027-03-03' }],
    ['Book flights 4th may p1', 'Book flights', { startDate: '2027-05-04', priority: 1 }],
    ['Pay rent on friday', 'Pay rent', { startDate: '2026-12-04' }],
    ['Book flights on jan 12', 'Book flights', { startDate: '2027-01-12' }],
    ['Turn on the heater', 'Turn on the heater', {}],
    ['Book flights 1/12/27', 'Book flights', { startDate: '2027-01-12' }],
    ['Plan next week', 'Plan', { startDate: '2026-11-30' }],
    ['File taxes by dec 4', 'File taxes', { deadline: '2026-12-04' }],
    ['File taxes due monday', 'File taxes', { deadline: '2026-11-30' }],
    ['Call Sam at 9am', 'Call Sam', { reminder: '2026-11-27T09:00' }],
    ['Call Sam tomorrow 9am', 'Call Sam', { startDate: '2026-11-28', reminder: '2026-11-28T09:00' }],
    ['Call Sam tomorrow at 2:30pm', 'Call Sam', { startDate: '2026-11-28', reminder: '2026-11-28T14:30' }],
    ['Call Sam in 30 minutes', 'Call Sam', { reminder: '2026-11-27T08:30' }],
    ['Call Sam in 2 hours', 'Call Sam', { reminder: '2026-11-27T10:00' }],
    ['Call Sam p1', 'Call Sam', { priority: 1 }],
    ['Call Sam #errand', 'Call Sam', { tagIds: ['errand'] }],
    ['Weed the beds #home/garden', 'Weed the beds', { tagIds: ['garden'] }],
    ['Weed the beds #garden', 'Weed the beds', { tagIds: ['garden'] }],
    ['Call Sam @home', 'Call Sam', { contextId: 'home' }],
    ['Call Sam @low-energy', 'Call Sam', { contextId: 'low' }],
    // Short days that are also words or names: lower case, where a date would go (1.29.0).
    ['Call Sam tod', 'Call Sam', { startDate: '2026-11-27' }],
    ['Call the dentist tom 9am', 'Call the dentist', { startDate: '2026-11-28', reminder: '2026-11-28T09:00' }],
    ['Call the dentist wed at 9 am', 'Call the dentist', { startDate: '2026-12-02', reminder: '2026-12-02T09:00' }],
    ['Mow the lawn sat p1', 'Mow the lawn', { startDate: '2026-11-28', priority: 1 }],
    ['Draft it sat by wed', 'Draft it', { startDate: '2026-11-28', deadline: '2026-12-02' }],
    ['Mow the lawn on sun with Ann', 'Mow the lawn with Ann', { startDate: '2026-11-29' }],
    ['Pay rent next wed', 'Pay rent', { startDate: '2026-12-02' }],
    ['Clean the car weekend', 'Clean the car', { startDate: '2026-11-28' }],
    ['Clean the car this weekend', 'Clean the car', { startDate: '2026-11-28' }],
    ['Plan the garden next wk', 'Plan the garden', { startDate: '2026-11-30' }],
    ['Book flights in 3d', 'Book flights', { startDate: '2026-11-30' }],
    ['Book flights in 2w', 'Book flights', { startDate: '2026-12-11' }],
    ['Attend the wedding 9am', 'Attend the wedding', { reminder: '2026-11-27T09:00' }],
    ['Call Tom 9am', 'Call Tom', { reminder: '2026-11-27T09:00' }],
  ])('%s', (title, rest, fields) => {
    const r = readTitle(title, ctx());
    expect(r.title).toBe(rest);
    expect(r.fields).toEqual(fields);
  });

  it('reads a repeat as a rule starting at its next date', () => {
    const r = readTitle('Water the plants every mon', ctx());
    expect(r.title).toBe('Water the plants');
    expect(r.fields.repeat?.rule).toMatchObject({ mode: 'fixed', unit: 'week', interval: 1, weekdays: [1] });
    expect(r.fields.repeat?.first).toBe('2026-11-30');
    const monthly = readTitle('Pay the water bill every 15th', ctx());
    expect(monthly.fields.repeat?.rule).toMatchObject({ unit: 'month', days: [{ ordinal: 15, weekday: null }] });
    expect(monthly.fields.repeat?.first).toBe('2026-12-15');
    expect(readTitle('Meet every 2nd tue', ctx()).fields.repeat?.rule.days).toEqual([{ ordinal: 2, weekday: 2 }]);
  });

  it('reads every! as a repeat after completion (conv. 2026-12-04-A)', () => {
    const r = readTitle('Change the water filter every! 2 weeks', ctx());
    expect(r.title).toBe('Change the water filter');
    expect(r.fields.repeat?.rule).toMatchObject({ mode: 'afterCompletion', unit: 'week', interval: 2 });
    expect(readTitle('Stretch every! day at 7am', ctx()).fields).toMatchObject({ repeat: { rule: { mode: 'afterCompletion', unit: 'day' } }, reminder: '07:00' });
  });

  it('reads on a day, every an interval and at a time together (conv. 2026-12-03-E)', () => {
    const r = readTitle('Water plants every 3 weeks on monday at 9am', ctx());
    expect(r.title).toBe('Water plants');
    expect(r.fields.repeat?.rule).toMatchObject({ mode: 'fixed', unit: 'week', interval: 3, weekdays: [1] });
    expect(r.fields.repeat?.first).toBe('2026-11-30');
    expect(r.fields.reminder).toBe('09:00');
    const rent = readTitle('Pay rent every month on the 15th', ctx());
    expect(rent.title).toBe('Pay rent');
    expect(rent.fields.repeat?.rule).toMatchObject({ unit: 'month', interval: 1, days: [{ ordinal: 15, weekday: null }] });
    expect(readTitle('File taxes every year on mar 1', ctx()).fields.repeat?.rule).toMatchObject({ unit: 'year', month: 3, days: [{ ordinal: 1, weekday: null }] });
    // An interval with no day falls on its first date's day: today, or the day it starts.
    expect(readTitle('Review every 3 weeks', ctx()).fields.repeat).toMatchObject({ rule: { interval: 3, weekdays: [5] }, first: '2026-11-27' });
    expect(readTitle('Review every 2 weeks starting dec 7', ctx()).fields.repeat).toMatchObject({ rule: { weekdays: [1] }, first: '2026-12-07' });
    // A start or end with no year is the next such date, even over six months ahead.
    expect(readTitle('Review every week starting jun 10', ctx()).fields.repeat).toMatchObject({ rule: { weekdays: [4] }, first: '2027-06-10' });
    expect(readTitle('Review every week ending jun 10', ctx()).fields.repeat?.rule.endDate).toBe('2027-06-10');
  });

  it('reads everything in one title', () => {
    const r = readTitle('Call the dentist tomorrow 9am p1 #errand @home', ctx());
    expect(r.title).toBe('Call the dentist');
    expect(r.fields).toEqual({ startDate: '2026-11-28', reminder: '2026-11-28T09:00', priority: 1, tagIds: ['errand'], contextId: 'home' });
    expect(r.words.map((w) => w.text)).toEqual(['tomorrow', '9am', 'p1', '#errand', '@home']);
  });

  it.each([
    ['Lunch with Tom'],
    ['Enjoy the sun'],
    ['Sat exam results'],
    ['Plan the weekend'],
    ['May I borrow it'],
    ['Plant seeds in may'],
    ['Plan the march'],
    ['Check if the 4th may be free'],
    ['Call Tom'],
    ['Lunch with tom'],
    ['Call tom about lunch'],
    ['Buy sun cream'],
    ['Mow the lawn Sat'],
    ['Send the quote by Wed'],
    ['Plan the weekend trip'],
    ['Plan next weekend'],
    ['Fix what broke last sat'],
    ['Watch a 3d film'],
    ['Print the model in 3D'],
    ['Call Sam tmr'],
    ['Call Sam tmrw'],
    ['Call Sam tues'],
    ['Call Sam by thur'],
    ['Call Sam next thurs'],
    ['Buy 1/2 gallon of milk'],
    ['Read 2 weeks of notes'],
    ['Plan a week of meals'],
    ['Room 12'],
    ['Plan the "next week" party'],
    ['Call Sam #unknown'],
    ['Call Sam @office'],
    ['tomorrow'],
  ])('leaves “%s” as it is', (title) => {
    const r = readTitle(title, ctx());
    expect(r.title).toBe(title);
    expect(r.fields).toEqual({});
  });

  it.each([
    ['Dentist Sat 9am', '9am', 'Type “sat” or “Saturday” to set the day'],
    ['Dentist Wed at 9am', 'at 9am', 'Type “wed” or “Wednesday” to set the day'],
    ['Dentist 9am Sun', '9am', 'Type “sun” or “Sunday” to set the day'],
    ['Dentist thurs 9am', '9am', 'Type “thu” or “Thursday” to set the day'],
    ['Dentist tmr 9am', '9am', 'Type “tom” or “tomorrow” to set the day'],
  ])('never puts the time in “%s” on today, saying why', (title, text, why) => {
    const r = readTitle(title, ctx());
    expect(r.fields).toEqual({});
    expect(r.title).toBe(title);
    expect(r.unused).toEqual([{ text, why }]);
  });

  it('keeps the time beside a day a repeat has read, or in a template’s task', () => {
    for (const day of ['Sat', 'sat', 'thurs'])
      expect(readTitle(`Run every ${day} 9am`, ctx()).fields, day).toMatchObject({ repeat: { rule: { unit: 'week' } }, reminder: '09:00' });
    expect(readTitle('Run Sat 9am', ctx({ template: true })).fields).toEqual({ reminder: '09:00' });
  });

  it('reads only the first of each kind', () => {
    const r = readTitle('Call Sam tomorrow or friday p1 p2', ctx());
    expect(r.title).toBe('Call Sam or friday p2');
    expect(r.fields).toEqual({ startDate: '2026-11-28', priority: 1 });
  });

  it('reads no reminder while reminders are off', () => {
    const r = readTitle('Call Sam tomorrow at 9am', ctx({ remindersOn: false }));
    expect(r.title).toBe('Call Sam at 9am');
    expect(r.fields).toEqual({ startDate: '2026-11-28' });
  });

  it('in a template’s task reads a time, priority, tags and context, but no dates or repeat', () => {
    const r = readTitle('Check the oil tomorrow at 9am every mon by fri p2', ctx({ template: true }));
    expect(r.title).toBe('Check the oil tomorrow every mon by fri');
    expect(r.fields).toEqual({ reminder: '09:00', priority: 2 });
  });

  it('keeps a repeat’s time as a time, and leaves its own dates as text', () => {
    const r = readTitle('Stand-up every weekday at 9:30am', ctx());
    expect(r.fields.reminder).toBe('09:30');
    expect(r.fields.repeat?.rule.weekdays).toEqual([1, 2, 3, 4, 5]);
    expect(r.title).toBe('Stand-up');
  });

  it('leaves a start date after the deadline as text, saying why', () => {
    const r = readTitle('Draft the report dec 10', ctx({ deadline: '2026-12-04' }));
    expect(r.fields).toEqual({});
    expect(r.unused).toEqual([{ text: 'dec 10', why: 'After the deadline (Dec 4)' }]);
    const both = readTitle('Draft the report dec 10 by dec 4', ctx());
    expect(both.fields).toEqual({ deadline: '2026-12-04' });
    expect(both.title).toBe('Draft the report dec 10');
  });

  it('puts a time alone on the task’s later start date', () => {
    expect(readTitle('Call Sam at 9am', ctx({ startDate: '2026-12-02' })).fields.reminder).toBe('2026-12-02T09:00');
  });

  it('skips words kept as text, and words outside the part read', () => {
    expect(readTitle('Review the notes from friday', ctx(), { kept: [{ from: 22, to: 28 }] }).fields).toEqual({});
    const title = 'Review friday notes tomorrow';
    expect(readTitle(title, ctx(), { from: 20 }).fields).toEqual({ startDate: '2026-11-28' });
  });
});

describe('typedPart', () => {
  it.each([
    ['', 'Call Sam tomorrow', 0, 17],
    ['Call Sam', 'Call Sam tomorrow', 8, 17],
    ['Call Sam', 'Call Sam p1 now', 8, 15],
    ['Review friday notes', 'Review friday notes tomorrow', 19, 28],
    ['Call Sam', 'Call Samuel', 5, 11],
    ['Call Sam', 'Call Sam', 8, 8],
  ])('%j → %j', (before, now, from, to) => {
    expect(typedPart(before, now)).toEqual({ from, to });
  });
});

describe('kept words', () => {
  it('leaves every word of a kept phrase as text', () => {
    const title = 'Call Sam tomorrow at 9am';
    const r = readTitle(title, ctx(), { kept: [{ from: 9, to: 17 }] });
    expect(r.fields).toEqual({ reminder: '2026-11-27T09:00' });
    expect(r.title).toBe('Call Sam tomorrow');
  });

  it('moves with text typed before them and stays put for text typed after', () => {
    const kept = [{ from: 9, to: 15 }];
    expect(shiftKept(kept, 'Pay rent friday', 'Pay the rent friday')).toEqual([{ from: 13, to: 19 }]);
    expect(shiftKept(kept, 'Pay rent friday', 'Pay rent friday p1')).toEqual(kept);
  });

  it('is dropped when the change runs into it', () => {
    expect(shiftKept([{ from: 9, to: 15 }], 'Pay rent friday', 'Pay rent fry')).toEqual([]);
  });
});

describe('words recognised but not used', () => {
  it('says why an unknown #tag or @context stays as text', () => {
    const r = readTitle('Pay bill #utilities @office', ctx());
    expect(r.fields).toEqual({});
    expect(r.unused.map((u) => u.why)).toEqual(['#utilities isn’t one of your tags', '@office isn’t one of your contexts']);
  });

  it('says nothing for a number after #', () => {
    expect(readTitle('Fix issue #4521', ctx()).unused).toEqual([]);
  });
});

describe('+Project', () => {
  it.each([
    ['Weed the beds +Garden', 'Weed the beds', { projectId: 'gardenp' }],
    ['Weed the beds +garden.', 'Weed the beds.', { projectId: 'gardenp' }],
    ['Order tiles +"Kitchen Remodel" tomorrow', 'Order tiles', { projectId: 'kitchen', startDate: '2026-11-28' }],
    ['Order tiles +“kitchen remodel” p1', 'Order tiles', { projectId: 'kitchen', priority: 1 }],
    ['+Garden Weed the beds', 'Weed the beds', { projectId: 'gardenp' }],
  ])('%s', (title, rest, fields) => {
    const r = readTitle(title, ctx());
    expect(r.title).toBe(rest);
    expect(r.fields).toEqual(fields);
  });

  it('reads only the first +Project', () => {
    const r = readTitle('Order tiles +Garden +"Kitchen Remodel"', ctx());
    expect(r.fields).toEqual({ projectId: 'gardenp' });
    expect(r.title).toBe('Order tiles +"Kitchen Remodel"');
  });

  it('leaves sums, a + alone and a +word in quotes as text', () => {
    for (const title of ['Check 1+1', 'Check +42', 'Ask about "+Garden" + more']) {
      const r = readTitle(title, ctx());
      expect(r.fields).toEqual({});
      expect(r.unused).toEqual([]);
    }
  });

  it('says why a name matching several projects, or none, stays as text', () => {
    const r = readTitle('Plan +"Weekly Review" +Garage', ctx());
    expect(r.fields).toEqual({});
    expect(r.unused.map((u) => u.why)).toEqual(['+"Weekly Review" matches 2 projects', '+Garage isn’t one of your projects']);
  });

  it('reads only the projects it is given (the focused area’s)', () => {
    expect(readTitle('Weed +Garden', ctx({ projects: [] })).fields).toEqual({});
  });

  it('keeps a kept +Project as text', () => {
    expect(readTitle('Weed +Garden', ctx(), { kept: [{ from: 5, to: 12 }] }).fields).toEqual({});
  });

  it('into a repeating project’s template: dates stay as text, with why, and a time is a time', () => {
    const r = readTitle('Sweep +Chores tomorrow by fri 9am', ctx());
    expect(r.fields).toEqual({ projectId: 'chores', reminder: '09:00' });
    expect(r.title).toBe('Sweep tomorrow by fri');
    expect(r.unused.map((u) => u.why)).toEqual(['A repeating project’s tasks take no dates', 'A repeating project’s tasks take no dates']);
  });

  it('reads nothing when the title would be left empty', () => {
    expect(readTitle('+Garden', ctx()).fields).toEqual({});
  });
});
