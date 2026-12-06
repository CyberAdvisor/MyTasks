"""
Task reminders in Apple Reminders, for the calendar helper (FR-21.10), and
ticks in Reminders sent back to complete tasks (FR-21.11).

calendar_sync.py calls `sync` on every reading, with each set-up gist's
decrypted mytasks.json. Every open task with a reminder gets a reminder in
the one Reminders list chosen at setup (title, due date with an alert, and
the project's name in the notes):

- a task with a date and time: one reminder;
- a repeating task's template with a regular schedule: one repeating
  reminder, built from its rule, at the template's time on its next date;
  its copies get none of their own;
- an after-completion repeat, and a repeating project's copies: a reminder
  for each copy, since a copy carries the date and time itself.

Only the title, notes, due date and repeat are ever set, and only when the
task's own title, project, reminder or rule changes, so what the user sets in
Reminders (such as Urgent) is left alone. Completing a task completes its
reminder; canceling, trashing, deleting it or clearing its reminder removes
it. A reminder ticked or deleted in Reminders isn't made again until the
task's reminder changes.

Which reminder belongs to which task is kept in reminders-state.json in the
helper's folder, under "<gist id>:<task id>". If that file is lost (or a
second Mac runs the helper), the list's reminders are matched again by title
and time rather than made twice.

Ticks come back (FR-21.11): each run also reads the reminders completed in
the list since the last run. A tick on a reminder made for one task (a
one-off, or a copy's) is found by its id; a tick on a repeating reminder is a
new completed reminder, matched to the repeating one by title and time, with
the day it was for. Reminders the helper completed itself are left out. The
ticks are kept in the state file until their task (or a repeating task's
copy for that day) is closed, or for 30 days, and calendar_sync.py writes
each gist's to its ticks.json for the app to apply.

EventKit is reached through JavaScript for Automation (osascript), as the
calendar is read. REMINDERS_JS answers one request at a time:

    {"action": "lists"}                    the reminder lists
    {"action": "create-list", "title": t}  make a list
    {"action": "read", "list": id, "since": iso?}
                                           the list's open reminders, and with
                                           "since", those completed since then
    {"action": "capture-read", "list": id} the capture list's open reminders,
                                           with their notes, link and repeats
    {"action": "apply", "list": id, "ops": [...]}

and prints JSON with the access status.

Adding tasks with Siri (FR-21.12): with capture set up, each run also reads
the list "My Tasks" (never the helper's own list), turns each open reminder
into an entry for inbox.json (`capture`), and deletes the reminders whose
tasks are in the gist, or were deleted there. A task's id is made from its
reminder's iCloud-wide id (`capture_id`), so the gist says which reminders
have been taken in, whatever happened to the pairing. Location reminders and
repeats My Tasks can't express are left in the list untouched.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import subprocess

NOT_ASKED = 0  # EKAuthorizationStatusNotDetermined
FULL_ACCESS = 3  # EKAuthorizationStatusFullAccess
TIMEOUT = 90  # seconds: up to 60 waiting for an answer to macOS's prompt, then the work
DEFAULT_LIST = 'My Tasks Reminders'  # the helper's own list, for tasks' reminders
CAPTURE_LIST = 'My Tasks'  # the list Siri adds to, for input only (FR-21.12)
UNTITLED = 'Untitled task'

AT = re.compile(r'^\d{4}-\d\d-\d\dT\d\d:\d\d$')  # a task's reminder: a local date and time
TIME = re.compile(r'^\d\d:\d\d$')  # a template's reminder: a time only
FREQUENCY = {'day': 0, 'week': 1, 'month': 2, 'year': 3}  # EKRecurrenceFrequency
TICK_DAYS = 30  # a tick waits this long at most for the app to apply it


class RemindersError(Exception):
    """A problem with Reminders, reported in one line; the calendar carries on."""


# ---------------------------------------------------------------------------
# EventKit, through JavaScript for Automation.

REMINDERS_JS = r"""
ObjC.import('Foundation');
ObjC.import('EventKit');

const REMINDER = 1;  // EKEntityTypeReminder

function text(v) { return v === undefined || v === null || v.isNil() ? '' : ObjC.unwrap(v); }
function list(v) {
  const out = [];
  if (v === undefined || v === null || v.isNil()) return out;
  for (let i = 0; i < v.count; i++) out.push(v.objectAtIndex(i));
  return out;
}
function pad(n) { return String(n).padStart(2, '0'); }
function wait(done, ms) {
  const until = Date.now() + ms;
  while (!done() && Date.now() < until) $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(0.1));
}

function accessStatus() { return Number($.EKEventStore.authorizationStatusForEntityType(REMINDER)); }

// Ask when macOS hasn't asked yet, so it shows its prompt for the app that
// started the helper; as for Calendar, wait for the status to change, up to
// 60 seconds.
function requestAccess() {
  const store = $.EKEventStore.alloc.init;
  const done = () => {};
  try {
    if (typeof store.requestFullAccessToRemindersWithCompletion === 'function') store.requestFullAccessToRemindersWithCompletion(done);
    else store.requestAccessToEntityTypeCompletion(REMINDER, done);
  } catch (err) {
    return;
  }
  wait(() => accessStatus() !== 0, 60000);
}

// "YYYY-MM-DDTHH:MM" (or a date alone) from a reminder's due date.
function dueOf(r) {
  const c = r.dueDateComponents;
  if (c.isNil()) return null;
  const y = Number(c.year), m = Number(c.month), d = Number(c.day), h = Number(c.hour), mi = Number(c.minute);
  if (!(y > 0 && y < 10000 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const date = y + '-' + pad(m) + '-' + pad(d);
  return h >= 0 && h < 24 ? date + 'T' + pad(h) + ':' + pad(mi >= 0 && mi < 60 ? mi : 0) : date;
}

// A local date and time as date components, in this Mac's time zone.
function components(due) {
  const [date, time] = due.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = (time || '09:00').split(':').map(Number);
  const c = $.NSDateComponents.alloc.init;
  c.setCalendar($.NSCalendar.currentCalendar);
  c.setTimeZone($.NSTimeZone.localTimeZone);
  c.setYear(y); c.setMonth(m); c.setDay(d); c.setHour(h); c.setMinute(mi);
  return c;
}

// The end of a local day, for a repeat's end date.
function endOfDay(date) {
  const c = components(date + 'T23:59');
  return $.NSCalendar.currentCalendar.dateFromComponents(c);
}

// An EKRecurrenceRule from the helper's description of a task's rule.
function recurrence(spec) {
  const days = spec.weekdays.map((w) => $.EKRecurrenceDayOfWeek.dayOfWeekWeekNumber(w.day, w.week));
  const end = spec.endCount ? $.EKRecurrenceEnd.recurrenceEndWithOccurrenceCount(spec.endCount)
    : spec.endDate ? $.EKRecurrenceEnd.recurrenceEndWithEndDate(endOfDay(spec.endDate)) : $();
  return $.EKRecurrenceRule.alloc.initRecurrenceWithFrequencyIntervalDaysOfTheWeekDaysOfTheMonthMonthsOfTheYearWeeksOfTheYearDaysOfTheYearSetPositionsEnd(
    spec.frequency, spec.interval,
    days.length ? $(days) : $(), spec.monthDays.length ? $(spec.monthDays) : $(), spec.months.length ? $(spec.months) : $(),
    $(), $(), $(), end);
}

function setDue(r, due) {
  r.setDueDateComponents(components(due));
  list(r.alarms).forEach((a) => r.removeAlarm(a));
  r.addAlarm($.EKAlarm.alarmWithRelativeOffset(0));  // at the due time, on every occurrence
}

function entry(r) {
  return { id: text(r.calendarItemIdentifier), title: text(r.title), due: dueOf(r), repeats: !!r.hasRecurrenceRules };
}

// A reminder in the capture list ("My Tasks"), with what adding it as a
// task needs: its repeat rules as numbers, and whether it's a location one.
function localDay(d) {
  const t = new Date(Number(d.timeIntervalSince1970) * 1000);
  return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
}
function nums(v) { return list(v).map((n) => Number(ObjC.unwrap(n))); }
function captured(r) {
  const rules = list(r.recurrenceRules).map((rr) => {
    const end = rr.recurrenceEnd;
    return {
      frequency: Number(rr.frequency),
      interval: Number(rr.interval),
      weekdays: list(rr.daysOfTheWeek).map((d) => ({ day: Number(d.dayOfTheWeek), week: Number(d.weekNumber) })),
      monthDays: nums(rr.daysOfTheMonth),
      months: nums(rr.monthsOfTheYear),
      other: list(rr.setPositions).length + list(rr.weeksOfTheYear).length + list(rr.daysOfTheYear).length,
      endCount: end.isNil() ? 0 : Number(end.occurrenceCount),
      endDate: end.isNil() || end.endDate.isNil() ? null : localDay(end.endDate),
    };
  });
  const location = list(r.alarms).some((a) => !a.structuredLocation.isNil() || Number(a.proximity) !== 0);
  return {
    id: text(r.calendarItemIdentifier),
    ext: text(r.calendarItemExternalIdentifier),
    title: text(r.title),
    notes: text(r.notes),
    url: r.URL.isNil() ? '' : text(r.URL.absoluteString),
    due: dueOf(r),
    location: location,
    rules: rules,
    created: r.creationDate.isNil() ? '' : isoTime(r.creationDate),
  };
}

function findList(store, id) {
  return list(store.calendarsForEntityType(REMINDER)).find((c) => text(c.calendarIdentifier) === id) || null;
}

// A time as the app writes one (toISOString): UTC, with milliseconds.
function isoTime(d) { return new Date(Number(d.timeIntervalSince1970) * 1000).toISOString(); }

// The reminders completed in the list since `since` (an ISO time): ticks.
function completedSince(store, cal, since) {
  let found = null;
  const start = $.NSDate.dateWithTimeIntervalSince1970(new Date(since).getTime() / 1000);
  store.fetchRemindersMatchingPredicateCompletion(
    store.predicateForCompletedRemindersWithCompletionDateStartingEndingCalendars(start, $(), $([cal])),
    (rs) => { found = list(rs); });
  wait(() => found !== null, 30000);
  if (found === null) throw new Error('Reminders did not answer in time.');
  return found.filter((r) => !r.completionDate.isNil())
    .map((r) => ({ id: text(r.calendarItemIdentifier), title: text(r.title), due: dueOf(r), at: isoTime(r.completionDate) }));
}

function openReminders(store, cal) {
  let found = null;
  store.fetchRemindersMatchingPredicateCompletion(
    store.predicateForIncompleteRemindersWithDueDateStartingEndingCalendars($(), $(), $([cal])),
    (rs) => { found = list(rs); });
  wait(() => found !== null, 30000);
  if (found === null) throw new Error('Reminders did not answer in time.');
  return found;
}

// One change; an error message, or '' when it worked.
function apply(store, cal, op, created) {
  let r;
  if (op.op === 'create') {
    r = $.EKReminder.reminderWithEventStore(store);
    r.setCalendar(cal);
  } else {
    r = store.calendarItemWithIdentifier(op.id);
    if (r.isNil() || text(r.calendar.calendarIdentifier) !== text(cal.calendarIdentifier)) return 'missing';
  }
  const error = Ref();
  if (op.op === 'delete') return store.removeReminderCommitError(r, true, error) ? '' : 'could not be removed';
  if (op.op === 'complete') r.setCompleted(true);
  if ('title' in op) r.setTitle(op.title);
  if ('notes' in op) r.setNotes(op.notes || $());
  if ('rule' in op) r.setRecurrenceRules(op.rule ? $([recurrence(op.rule)]) : $());
  if ('due' in op) setDue(r, op.due);
  if (!store.saveReminderCommitError(r, true, error)) return 'could not be saved';
  if (op.op === 'create') created[op.ref] = text(r.calendarItemIdentifier);
  return '';
}

function run() {
  const req = REQUEST;
  if (accessStatus() === 0) requestAccess();
  const out = { status: accessStatus() };
  if (out.status !== 3) return JSON.stringify(out);
  const store = $.EKEventStore.alloc.init;
  if (req.action === 'lists') {
    out.lists = list(store.calendarsForEntityType(REMINDER)).map((c) => ({ id: text(c.calendarIdentifier), title: text(c.title) }));
    return JSON.stringify(out);
  }
  if (req.action === 'create-list') {
    const cal = $.EKCalendar.calendarForEntityTypeEventStore(REMINDER, store);
    cal.setTitle(req.title);
    cal.setSource(store.defaultCalendarForNewReminders.source);
    if (!store.saveCalendarCommitError(cal, true, Ref())) throw new Error('The list could not be made.');
    out.id = text(cal.calendarIdentifier);
    return JSON.stringify(out);
  }
  const cal = findList(store, req.list);
  if (!cal) { out.missingList = true; return JSON.stringify(out); }
  if (req.action === 'capture-read') {
    out.open = openReminders(store, cal).map(captured);
    return JSON.stringify(out);
  }
  if (req.action === 'read') {
    out.open = openReminders(store, cal).map(entry);
    if (req.since) out.done = completedSince(store, cal, req.since);
    return JSON.stringify(out);
  }
  out.created = {};
  out.failed = {};
  req.ops.forEach((op) => {
    let problem;
    try { problem = apply(store, cal, op, out.created); } catch (err) { problem = String(err); }
    if (problem) out.failed[op.ref || op.id] = problem;
  });
  return JSON.stringify(out);
}
"""


def js_input(request: dict) -> str:
    """REMINDERS_JS with the request as its first line, `const REQUEST = <JSON>;`.

    The request carries task titles and notes, so it goes to osascript on
    standard input with the script, never on its command line, where other
    programs on the Mac could read it and a long list of changes could pass
    the argument-size limit. ASCII-only JSON is a JavaScript value with no
    line break in it, so nothing in a title can end the line or the value.
    """
    return f'const REQUEST = {json.dumps(request, ensure_ascii=True)};\n{REMINDERS_JS}'


def run_js(request: dict, run=subprocess.run) -> dict:
    """Send one request to REMINDERS_JS; its answer, once access is given."""
    try:
        r = run(['osascript', '-l', 'JavaScript', '-'], input=js_input(request),
                capture_output=True, text=True, timeout=TIMEOUT)
    except subprocess.TimeoutExpired:
        raise RemindersError('Reminders took too long to answer; trying again at the next reading.') from None
    if r.returncode != 0:
        raise RemindersError(f'Reminders could not be reached: {r.stderr.strip()[:300]}')
    answer = json.loads(r.stdout)
    if answer.get('status') == NOT_ASKED:
        raise RemindersError(
            "macOS's Reminders prompt wasn't answered. Run the shortcut (or start the helper) "
            'again and click Allow when macOS asks.'
        )
    if answer.get('status') != FULL_ACCESS:
        raise RemindersError(
            'No Reminders access. In System Settings > Privacy & Security > Reminders, turn on '
            'Shortcuts (or Terminal, when running it there), then start the helper again.'
        )
    if answer.get('missingList'):
        raise RemindersError('The Reminders list the helper uses was not found. Run setup again to choose one.')
    return answer


# ---------------------------------------------------------------------------
# Which reminders the tasks call for.


def records(payload: dict, table: str) -> dict:
    """A table of the decrypted task list by id, leaving out anything that isn't a record."""
    rows = ((payload.get('tables') or {}).get(table)) or []
    return {r['id']: r for r in rows if isinstance(r, dict) and isinstance(r.get('id'), str)}


def is_open(task: dict, projects: dict) -> bool:
    """Open, not in the Trash or deleted, and not in a project that is."""
    if task.get('deletedAt') or task.get('trashedAt') or task.get('status') != 'open':
        return False
    project = projects.get(task.get('projectId'))
    return not (project and (project.get('deletedAt') or project.get('trashedAt')))


def recurrence(rule: dict) -> dict | None:
    """
    A task's repeat rule (RepeatRule in src/lib/model/types.ts) as REMINDERS_JS
    builds an EKRecurrenceRule: weekdays 1 (Sunday) to 7, a day of the month
    (−1 for the last) or a weekday with its week (2nd Tuesday, −1 for the
    last), and the copies still to come when it ends after a number of times.
    None when the rule can't be expressed (or has no copies left).
    """
    if rule.get('unit') not in FREQUENCY:
        return None
    weekdays, month_days = [], []
    if rule['unit'] == 'week':
        weekdays = [{'day': d + 1, 'week': 0} for d in rule.get('weekdays') or [] if isinstance(d, int) and 0 <= d <= 6]
    elif rule['unit'] in ('month', 'year'):
        for day in rule.get('days') or []:
            ordinal, weekday = day.get('ordinal'), day.get('weekday')
            if not isinstance(ordinal, int):
                continue
            if weekday is None:
                month_days.append(ordinal)
            elif isinstance(weekday, int) and 0 <= weekday <= 6:
                weekdays.append({'day': weekday + 1, 'week': ordinal})
    spec = {
        'frequency': FREQUENCY[rule['unit']],
        'interval': max(1, int(rule.get('interval') or 1)),
        'weekdays': weekdays,
        'monthDays': month_days,
        'months': [rule['month']] if rule['unit'] == 'year' and rule.get('month') else [],
        'endCount': 0,
        'endDate': rule.get('endDate'),
    }
    if rule.get('endCount'):
        spec['endCount'] = rule['endCount'] - (rule.get('made') or 0)
        if spec['endCount'] <= 0:
            return None
    return spec


def wanted(gist_id: str, payload: dict) -> tuple[dict, set]:
    """
    The reminders one gist's tasks call for, by key, and the keys of its
    completed tasks (whose reminders are completed rather than removed; a
    canceled task's is removed).
    """
    todos, projects = records(payload, 'todos'), records(payload, 'projects')
    out, completed = {}, set()
    regular = {}  # template id: its repeat reminder's spec, before the date is worked out
    for t in todos.values():
        key = f'{gist_id}:{t["id"]}'
        if t.get('status') == 'completed' and not t.get('trashedAt') and not t.get('deletedAt'):
            completed.add(key)
        reminder, rule = t.get('reminder'), t.get('repeat')
        if not isinstance(reminder, str) or not is_open(t, projects):
            continue
        project = projects.get(t.get('projectId')) or {}
        if project.get('repeat'):
            continue  # a task in a repeating project's template: its copies have their own
        base = {'title': t.get('title') or UNTITLED, 'notes': project.get('title') or '', 'value': reminder}
        if isinstance(rule, dict):
            spec = recurrence(rule)
            if (rule.get('mode') == 'fixed' and not rule.get('paused') and spec and TIME.match(reminder)
                    and isinstance(t.get('startDate'), str)):
                regular[t['id']] = dict(base, kind='repeat', rule=spec, date=t['startDate'], time=reminder)
        elif AT.match(reminder):
            out[key] = dict(base, kind='once', rule=None, due=reminder)
    for t in todos.values():  # a regular repeat's copies are its one reminder's occurrences
        template = t.get('repeatOf')
        if template in regular:
            out.pop(f'{gist_id}:{t["id"]}', None)
            if is_open(t, projects) and isinstance(t.get('reminder'), str) and AT.match(t['reminder']):
                day = t['reminder'][:10]  # its earliest open copy is the occurrence still to come
                regular[template]['date'] = min(regular[template]['date'], day)
    for template, spec in regular.items():
        date, time_ = spec.pop('date'), spec.pop('time')
        out[f'{gist_id}:{template}'] = dict(spec, due=f'{date}T{time_}')
    return out, completed


# ---------------------------------------------------------------------------
# Matching the tasks to the list.


def plan(want: dict, completed: set, items: dict, open_list: list) -> tuple[list, dict]:
    """
    The changes that bring the list in line with `want`, and the pairing
    afterwards. `items` is the pairing from last time ({key: {id, kind, title,
    notes, due, rule, value, done?}}), `open_list` the list's open reminders
    as REMINDERS_JS reads them. Keys of gists not read this time must be left
    out of `want` and `items` by the caller.
    """
    live = {r['id']: r for r in open_list}
    claimed = {e['id'] for e in items.values() if e.get('id')}
    ops, after = [], {}
    for key, e in items.items():
        w = want.get(key)
        if e.get('done'):
            if w and w['value'] == e['value']:
                after[key] = e  # ticked or deleted in Reminders: not made again
            continue
        r = live.get(e['id'])
        if r is None:
            if w:
                after[key] = dict(e, done=True)
            continue
        if not w or w['kind'] != e['kind']:
            how = 'complete' if key in completed and e['kind'] == 'once' and not w else 'delete'
            ops.append({'op': how, 'id': e['id']})
            continue
        change = {f: w[f] for f in ('title', 'notes') if w[f] != e[f]}
        if w['kind'] == 'once':
            if w['due'] != e['due']:
                change['due'] = w['due']
        elif w['rule'] != e['rule'] or w['due'][10:] != e['due'][10:]:
            change.update(rule=w['rule'], due=w['due'])
        elif r['due'] and r['due'][:10] < w['due'][:10]:
            change['due'] = w['due']  # its occurrence was done in My Tasks: on to the next
        if change:
            ops.append(dict(change, op='change', id=e['id']))
        after[key] = dict(e, title=w['title'], notes=w['notes'], rule=w['rule'], value=w['value'],
                          due=change.get('due', e['due']))
    for key, w in want.items():
        if key in after:
            continue
        found = next((r for r in open_list if r['id'] not in claimed and r['title'] == w['title'] and r['due']
                      and (r['due'] == w['due'] if w['kind'] == 'once' else r['repeats'] and r['due'][10:] == w['due'][10:])),
                     None)
        entry = {f: w[f] for f in ('kind', 'title', 'notes', 'due', 'rule', 'value')}
        if found:  # made earlier, by a lost pairing or another Mac
            claimed.add(found['id'])
            after[key] = dict(entry, id=found['id'])
            continue
        ops.append({'op': 'create', 'ref': key, 'title': w['title'], 'notes': w['notes'], 'due': w['due'], 'rule': w['rule']})
        after[key] = dict(entry, id=None)
    return ops, after


def sync(settings: dict, lists: dict, state: dict, js=run_js, now: str | None = None) -> int:
    """
    Bring the Reminders list in line with the gists read this time (`lists`:
    {gist id: decrypted mytasks.json}), and note the reminders ticked since
    the last run (FR-21.11). `settings` is the helper's reminders setting
    ({list, title}); `state` the pairing and the ticks, kept between runs;
    `now` (an ISO time) is for tests. How many changes were made.
    """
    now = now or utc_now()
    if state.get('list') != settings['list']:
        set_aside(state, settings['list'])
    items = state.setdefault('items', {})
    read = set(lists)
    mine = {k: e for k, e in items.items() if k.split(':', 1)[0] in read}
    want, completed = {}, set()
    for gist_id, payload in lists.items():
        w, c = wanted(gist_id, payload)
        want.update(w)
        completed |= c
    request = {'action': 'read', 'list': settings['list']}
    if state.get('ticksSince'):
        request['since'] = state['ticksSince']
    answer = js(request)
    open_list = answer['open']
    note_ticks(state, answer.get('done') or [], items)
    state['ticksSince'] = now  # the first run only starts the count: nothing earlier is sent
    ops, after = plan(want, completed, mine, open_list)
    if ops:
        answer = js({'action': 'apply', 'list': settings['list'], 'ops': ops})
        for key, e in after.items():
            if e['id'] is None:
                e['id'] = answer['created'].get(key)
        failed = answer.get('failed') or {}
        for key, e in list(after.items()):
            if e['id'] is None:
                del after[key]  # not made: tried again next time
            elif failed.get(e['id']) == 'missing':
                after[key] = dict(e, done=True)
        own = state.setdefault('ownDone', {})
        for op in ops:  # completed here, so not a tick when read back
            if op['op'] == 'complete' and op['id'] not in failed:
                own[op['id']] = now
    state['items'] = {k: e for k, e in items.items() if k.split(':', 1)[0] not in read}
    state['items'].update(after)
    prune_ticks(state, lists, now)
    return len(ops)


# ---------------------------------------------------------------------------
# Ticks in Reminders, sent back to complete tasks (FR-21.11).


def set_aside(state: dict, list_id: str) -> None:
    """
    Fit a pairing to the list it's used with. One kept for another list
    (written during setup by a helper still running, say) is set aside
    whole: the list's reminders are matched again by title and time
    (`plan`), the rest made, and the ticks' count starts again. One with no
    list named (from 1.26.0 or earlier) keeps its pairs and ticks, but
    forgets which reminders were ticked or deleted in Reminders, so a
    pairing written for another list can't stop this one's reminders being
    made. What's waiting in the capture list is kept either way.
    """
    items = state.get('items') or {}
    if state.get('list'):
        items = {}
        state.pop('ticksSince', None)
    else:
        items = {k: e for k, e in items.items() if not e.get('done')}
    state['items'] = items
    state['list'] = list_id


def utc_now() -> str:
    """Now, as the app writes times (toISOString)."""
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def note_ticks(state: dict, done: list, items: dict) -> None:
    """
    Keep a tick for each reminder completed in the list (`done`, as
    REMINDERS_JS reads them) that belongs to a task, in state['ticks']:
    {reminder id: {gist, task, at, day?}}. A reminder made for one task is
    found by its id; a tick on a repeating one is a new reminder, matched to
    the repeating one by title and time, with the day it was for. Reminders
    the helper completed itself, and ones it didn't make, are left out.
    """
    ticks, own = state.setdefault('ticks', {}), state.get('ownDone') or {}
    for r in done:
        if r['id'] in own or r['id'] in ticks:
            continue
        key = next((k for k, e in items.items() if e.get('id') == r['id'] and e['kind'] == 'once'), None)
        day = None
        if key is None and r.get('due') and len(r['due']) > 10:
            key = next((k for k, e in items.items() if e['kind'] == 'repeat' and e.get('id') and not e.get('done')
                        and e['title'] == r['title'] and e['due'][10:] == r['due'][10:]), None)
            day = r['due'][:10]
        if key is None:
            continue
        gist_id, task_id = key.split(':', 1)
        ticks[r['id']] = dict({'gist': gist_id, 'task': task_id, 'at': r['at']}, **({'day': day} if day else {}))


def prune_ticks(state: dict, lists: dict, now: str) -> None:
    """
    Drop ticks older than TICK_DAYS, and those of the gists read this time
    whose task is closed or gone: for a repeating task, its copy for that day
    (the copy the app may still have to make, so a missing copy keeps it).
    Also forget the helper's own completions after TICK_DAYS.
    """
    oldest = (dt.datetime.fromisoformat(now.replace('Z', '+00:00')) - dt.timedelta(days=TICK_DAYS)).isoformat()
    oldest = oldest.replace('+00:00', 'Z')
    state['ownDone'] = {i: at for i, at in (state.get('ownDone') or {}).items() if at >= oldest}
    kept = {}
    for rid, tick in (state.get('ticks') or {}).items():
        if tick['at'] < oldest:
            continue
        payload = lists.get(tick['gist'])
        if payload is not None:
            todos, projects = records(payload, 'todos'), records(payload, 'projects')
            task = todos.get(tick['task'])
            if task is None or task.get('deletedAt') or task.get('trashedAt'):
                continue
            if tick.get('day'):
                copy = todos.get(copy_id(tick['task'], tick['day']))
                if copy is not None and not is_open(copy, projects):
                    continue
            elif not is_open(task, projects):
                continue
        kept[rid] = tick
    state['ticks'] = kept


def ticks_for(state: dict, gist_id: str) -> list:
    """One gist's ticks as ticks.json holds them: [{task, at, day?}], oldest first."""
    out = [{k: v for k, v in t.items() if k != 'gist'} for t in (state.get('ticks') or {}).values() if t['gist'] == gist_id]
    return sorted(out, key=lambda t: (t['at'], t['task']))


# ---------------------------------------------------------------------------
# Adding tasks with Siri (FR-21.12).


WEEK, MONTH, YEAR = 1, 2, 3  # EKRecurrenceFrequency
UNIT = {0: 'day', 1: 'week', 2: 'month', 3: 'year'}


def repeat_rule(rules: list, due: str | None):
    """
    A reminder's repeat (its EKRecurrenceRules, as REMINDERS_JS reads them) as
    a task's RepeatRule (src/lib/model/types.ts), on a fixed schedule: None
    when it doesn't repeat, False when My Tasks can't express it (several
    rules, set positions, weeks or days of the year, a weekly rule with week
    numbers, a monthly or yearly weekday with no week, several months). A rule
    with no days takes them from the due date, as Reminders does.
    """
    if not rules:
        return None
    if len(rules) > 1 or not due:
        return False
    r = rules[0]
    unit = UNIT.get(r.get('frequency'))
    if unit is None or r.get('other'):
        return False
    day = dt.date.fromisoformat(due[:10])
    weekdays, days, month = [], [], None
    marks = r.get('weekdays') or []
    month_days = r.get('monthDays') or []
    if unit == 'day':
        if marks or month_days:
            return False
    elif unit == 'week':
        if month_days or any(m['week'] for m in marks):
            return False
        weekdays = sorted({m['day'] - 1 for m in marks}) or [(day.weekday() + 1) % 7]
    else:
        if any(not m['week'] for m in marks):
            return False
        days = [{'ordinal': n, 'weekday': None} for n in month_days]
        days += [{'ordinal': m['week'], 'weekday': m['day'] - 1} for m in marks]
        days = days or [{'ordinal': day.day, 'weekday': None}]
        if unit == 'year':
            months = r.get('months') or [day.month]
            if len(months) > 1:
                return False
            month = months[0]
    for d in days:
        if not (d['ordinal'] == -1 or 1 <= d['ordinal'] <= (5 if d['weekday'] is not None else 31)):
            return False
    if not all(0 <= w <= 6 for w in weekdays) or any(d['weekday'] is not None and not 0 <= d['weekday'] <= 6 for d in days):
        return False
    return {
        'mode': 'fixed', 'unit': unit, 'interval': max(1, int(r.get('interval') or 1)),
        'weekdays': weekdays, 'days': days if unit in ('month', 'year') else [], 'month': month,
        'endCount': r.get('endCount') or None, 'endDate': r.get('endDate') or None,
        'made': 0, 'deadlineDays': None, 'paused': False,
    }


def capture_id(reminder: dict) -> str:
    """The task id for a captured reminder, from its iCloud-wide id (its local one if it has none)."""
    return hashed_id(f'reminder|{reminder.get("ext") or reminder["id"]}')


def capture_entry(r: dict) -> dict | None:
    """
    One open reminder in the capture list as inbox.json holds it: {id, title,
    notes, at, date?, time?, repeat?}; its link goes into the notes. None for
    a location reminder or a repeat My Tasks can't express: left untouched.
    """
    if r.get('location'):
        return None
    rule = repeat_rule(r.get('rules') or [], r.get('due'))
    if rule is False:
        return None
    notes = r.get('notes') or ''
    url = r.get('url') or ''
    if url and url not in notes:
        notes = f'{notes}\n{url}' if notes else url
    entry = {'id': capture_id(r), 'title': r.get('title') or '', 'notes': notes, 'at': r.get('created') or ''}
    due = r.get('due')
    if due:
        entry['date'] = due[:10]
        if len(due) > 10:
            entry['time'] = due[11:16]
    if rule:
        entry['repeat'] = rule
    return entry


def capture(settings: dict, payload: dict | None, state: dict, js=run_js) -> list:
    """
    One pass over the capture list (`settings`: {list, title, gist}): delete
    the reminders already taken in (their task, or its deletion's record, is in
    the gist's `payload`), and return the rest as inbox.json's entries, oldest
    first. Reminders noted as seen at setup (state['captureSeen']) are left
    alone. With no payload (the gist couldn't be read) nothing is deleted.
    """
    answer = js({'action': 'capture-read', 'list': settings['list']})
    open_list = answer['open']
    seen = set(state.get('captureSeen') or [])
    state['captureSeen'] = sorted(seen & {r['id'] for r in open_list})
    known = records(payload, 'todos') if payload is not None else {}
    ops, entries = [], []
    for r in open_list:
        if r['id'] in seen:
            continue
        if capture_id(r) in known:
            ops.append({'op': 'delete', 'id': r['id']})
            continue
        entry = capture_entry(r)
        if entry:
            entries.append(entry)
    if ops:
        js({'action': 'apply', 'list': settings['list'], 'ops': ops})
    return sorted(entries, key=lambda e: (e['at'], e['id']))


def fnv(text: str, seed: int) -> int:
    """32-bit FNV-1a from `seed`, as fnv in src/lib/model/repeat.ts."""
    h = seed & 0xFFFFFFFF
    for ch in text:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def copy_id(template_id: str, date: str) -> str:
    """The id of the copy a repeating task makes for `date`: copyId in src/lib/model/repeat.ts."""
    return hashed_id(f'{template_id}|{date}')


def hashed_id(key: str) -> str:
    """A UUID-shaped id made from `key`, as copyId makes one."""
    h = ''.join(f'{fnv(key, seed):08x}' for seed in (0x811C9DC5, 0x01000193, 0x9E3779B9, 0x85EBCA6B))
    variant = format((int(h[16], 16) & 0x3) | 0x8, 'x')
    return f'{h[0:8]}-{h[8:12]}-8{h[13:16]}-{variant}{h[17:20]}-{h[20:32]}'


def counts(state: dict) -> dict:
    """How many reminders each gist has in the list: {gist id: n}."""
    out = {}
    for key, e in (state.get('items') or {}).items():
        if not e.get('done'):
            gist_id = key.split(':', 1)[0]
            out[gist_id] = out.get(gist_id, 0) + 1
    return out


def waiting(state: dict) -> dict:
    """How many ticks each gist has waiting for the app: {gist id: n}."""
    out = {}
    for t in (state.get('ticks') or {}).values():
        out[t['gist']] = out.get(t['gist'], 0) + 1
    return out


# ---------------------------------------------------------------------------
# Setup.


def choose_list(ask=input, js=run_js, current: dict | None = None) -> dict | None:
    """
    Setup's question: which list gets the reminders. A number picks one, 0
    leaves reminders off (None), and Enter keeps the list the helper already
    uses (`current`: {list, title}), or on a first setup uses (or makes)
    "My Tasks Reminders". It only sets the list: what's already in any list
    is left for the user.
    """
    lists = js({'action': 'lists'})['lists']
    kept = next((entry for entry in lists if current and entry['id'] == current.get('list')), None)
    same = next((entry for entry in lists if entry['title'] == DEFAULT_LIST), None)
    if kept:
        enter = f'Enter to keep your list "{kept["title"]}"'
    else:
        enter = f'Enter to use your list "{DEFAULT_LIST}"' if same else f'Enter to make a new list named "{DEFAULT_LIST}"'
    print('\nReminders: each task with a reminder can get one in Apple Reminders, in one list for all your gists.')
    print(f'Keep it apart from "{CAPTURE_LIST}", which is only for what you add with Siri.')
    print('Your Reminders lists:')
    for i, entry in enumerate(lists, 1):
        print(f'  {i}. {entry["title"]}')
    while True:
        answer = ask(f'List for reminders: a number from the list above, {enter}, or 0 for none: ').strip()
        if answer == '0':
            return None
        if not answer:
            if kept:
                return {'list': kept['id'], 'title': kept['title']}
            return {'list': same['id'], 'title': DEFAULT_LIST} if same else {'list': None, 'title': DEFAULT_LIST}
        if answer.isdigit() and 1 <= int(answer) <= len(lists):
            chosen = lists[int(answer) - 1]
            return {'list': chosen['id'], 'title': chosen['title']}
        print(f'Type a number from 1 to {len(lists)}, Enter, or 0.')


def make_list(choice: dict, js=run_js) -> dict:
    """The chosen list, made now if it's a new one."""
    if choice['list']:
        return choice
    return dict(choice, list=js({'action': 'create-list', 'title': choice['title']})['id'])


LISTS_GUIDE = (
    'Three Reminders lists, each with one job:\n'
    '  - your own reminders (such as "Reminders"): the helper never touches them;\n'
    f'  - "{CAPTURE_LIST}": only what you add with Siri, waiting to go into My Tasks;\n'
    f'  - the helper\'s own list (such as "{DEFAULT_LIST}"): your tasks\' reminders from My Tasks.'
)


def choose_capture(helper: dict, gists: list, ask=input, js=run_js) -> dict | None:
    """
    Setup's question on adding tasks with Siri (FR-21.12), asked once the
    helper's own list (`helper`: {list, title}) is chosen. `gists`: the set-up
    gists [{id, name}]. Nothing already in Reminders is renamed, moved or
    deleted: a helper list called "My Tasks" is named with what to do, and
    capture stays off. Makes "My Tasks" when it's missing. Only sets the
    lists: whatever is in "My Tasks" comes in. Returns {list, title, gist,
    seen} (seen: always empty; kept for the helper's record), or None for off.
    """
    print(f'\nAdding tasks with Siri: make "{CAPTURE_LIST}" your default Reminders list, say "Remind me to buy milk",')
    print('and the helper adds it to My Tasks\' Inbox,')
    print(f'then deletes the reminder from "{CAPTURE_LIST}". A reminder with a time keeps it, in the helper\'s own list.')
    print(LISTS_GUIDE)
    if ask(f'Add tasks with Siri from the Reminders list "{CAPTURE_LIST}"? (y/N): ').strip().lower() not in ('y', 'yes'):
        return None
    if helper['title'] == CAPTURE_LIST:
        print(f'The helper\'s own list is called "{CAPTURE_LIST}", so it can\'t also take in what you add with Siri.')
        print(f'In Reminders, rename that list (for example to "{DEFAULT_LIST}"), then run setup again and choose it')
        print('for reminders. Adding tasks with Siri stays off until then.')
        return None
    lists = js({'action': 'lists'})['lists']
    found = next((entry for entry in lists if entry['title'] == CAPTURE_LIST), None)
    if found:
        list_id = found['id']
    else:
        list_id = js({'action': 'create-list', 'title': CAPTURE_LIST})['id']
        print(f'Made the list "{CAPTURE_LIST}".')
    gist = gists[0]
    if len(gists) > 1:
        print('Which gist do the tasks you add with Siri go into?')
        for i, g in enumerate(gists, 1):
            print(f'  {i}. {g["name"]}')
        while True:
            answer = ask(f'A number from 1 to {len(gists)}: ').strip()
            if answer.isdigit() and 1 <= int(answer) <= len(gists):
                gist = gists[int(answer) - 1]
                break
    return {'list': list_id, 'title': CAPTURE_LIST, 'gist': gist['id'], 'seen': []}
