"""
Tests for reminders.py (FR-21.10 to FR-21.12), with a made-up Reminders list in memory
in place of EventKit, and calendar_sync.py's fake GitHub; nothing touches a
real Reminders list, Keychain or gist.
helper/testdata/ticks-envelope.json is a ticks.json written with a fixed IV:
test_ticks_fixture checks the helper still writes exactly that file, and
tests/ticks.test.ts checks the app opens it; helper/testdata/inbox-envelope.json
the same for inbox.json and tests/inbox.test.ts.
Run: python3 -m unittest discover helper (the PR check's build job runs them).
"""
import datetime as dt
import io
import json
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(__file__))
import calendar_sync as cs  # noqa: E402
import reminders as rm  # noqa: E402
from test_calendar_sync import IV, PASSPHRASE, SALT, TODAY, FakeGitHub, event, raw  # noqa: E402

LIST = 'L1'
SETTINGS = {'list': LIST, 'title': 'My Tasks Reminders'}
CAPTURE = 'C1'  # the list "My Tasks", for what's added with Siri
CAPTURING = {'list': CAPTURE, 'title': 'My Tasks', 'gist': 'g1'}
TICKS_FIXTURE = os.path.join(os.path.dirname(__file__), 'testdata', 'ticks-envelope.json')
INBOX_FIXTURE = os.path.join(os.path.dirname(__file__), 'testdata', 'inbox-envelope.json')
SIRI = 'C7E1A0B2-3D4F-4A5B-8C6D-7E8F9A0B1C2D'  # a reminder's iCloud-wide id, and the task id made from it,
SIRI_TASK = '4d27ccbe-a5f8-871c-9652-5072de589c14'  # also checked in tests/inbox.test.ts
TEMPLATE = '0193a4b2-7c11-7000-8000-000000000001'  # a template id, and its copy for 2026-11-27 as the app makes it
COPY = '6f55af28-0313-854e-b4ba-7a14201cb326'  # copyId(TEMPLATE, '2026-11-27'), also checked in tests/ticks.test.ts
T0, T1, T2, T3 = ('2026-11-25T17:00:00.000Z', '2026-11-25T17:05:00.000Z', '2026-11-25T17:10:00.000Z',
                  '2026-11-25T17:20:00.000Z')


class FakeReminders:
    """REMINDERS_JS's answers, from lists of reminders kept in memory."""

    def __init__(self):
        self.lists = {LIST: 'My Tasks Reminders', 'L2': 'Groceries'}
        self.items = {}  # id: {list, title, notes, due, rule, urgent, completed, at}
        self.made = 0
        self.ops = []  # every change asked for, in order
        self.clock = T1  # when the helper's own completions happen

    def add(self, title, due, rule=None, list_id=LIST):
        """A reminder made outside the helper (or by a run whose pairing was lost)."""
        self.made += 1
        rid = f'R{self.made}'
        self.items[rid] = {'list': list_id, 'title': title, 'notes': '', 'due': due, 'rule': rule, 'urgent': False,
                           'completed': False, 'at': None}
        return rid

    def siri(self, title, due=None, rules=(), notes='', url='', location=False, ext=None, created=T0, list_id=CAPTURE):
        """A reminder added with Siri to the capture list."""
        rid = self.add(title, due, list_id=list_id)
        self.items[rid].update(ext=ext if ext is not None else f'X{rid}', rules=list(rules), notes=notes, url=url,
                               location=location, created=created)
        return rid

    def tick(self, rid, at):
        """Ticked in Reminders: a one-off is completed; a repeating one moves on a day and leaves a new completed reminder."""
        r = self.items[rid]
        if not r['rule']:
            r.update(completed=True, at=at)
            return rid
        done = self.add(r['title'], r['due'])
        self.items[done].update(completed=True, at=at)
        day = dt.date.fromisoformat(r['due'][:10]) + dt.timedelta(days=1)
        r['due'] = day.isoformat() + r['due'][10:]
        return done

    def open(self, list_id=LIST):
        return {rid: r for rid, r in self.items.items() if r['list'] == list_id and not r['completed']}

    def __call__(self, request):
        action = request['action']
        if action == 'lists':
            return {'status': rm.FULL_ACCESS, 'lists': [{'id': i, 'title': t} for i, t in self.lists.items()]}
        if action == 'create-list':
            self.lists['L9'] = request['title']
            return {'status': rm.FULL_ACCESS, 'id': 'L9'}
        if action == 'capture-read':
            return {'status': rm.FULL_ACCESS, 'open': [
                {'id': rid, 'ext': r.get('ext', ''), 'title': r['title'], 'notes': r['notes'], 'url': r.get('url', ''),
                 'due': r['due'], 'location': r.get('location', False), 'rules': r.get('rules', []), 'created': r.get('created', '')}
                for rid, r in self.open(request['list']).items()]}
        if action == 'read':
            answer = {'status': rm.FULL_ACCESS, 'open': [
                {'id': rid, 'title': r['title'], 'due': r['due'], 'repeats': bool(r['rule'])}
                for rid, r in self.open(request.get('list', LIST)).items()]}
            if request.get('since'):
                answer['done'] = [{'id': rid, 'title': r['title'], 'due': r['due'], 'at': r['at']}
                                  for rid, r in self.items.items()
                                  if r['list'] == LIST and r['completed'] and (r['at'] or '') >= request['since']]
            return answer
        created, failed = {}, {}
        for op in request['ops']:
            self.ops.append(op)
            if op['op'] == 'create':
                rid = self.add(op['title'], op['due'], op['rule'])
                self.items[rid]['notes'] = op['notes']
                created[op['ref']] = rid
                continue
            r = self.items.get(op['id'])
            if r is None:
                failed[op['id']] = 'missing'
            elif op['op'] == 'delete':
                del self.items[op['id']]
            elif op['op'] == 'complete':
                r.update(completed=True, at=self.clock)
            else:
                r.update({f: op[f] for f in ('title', 'notes', 'due', 'rule') if f in op})
        return {'status': rm.FULL_ACCESS, 'created': created, 'failed': failed}


def task(tid='t1', title='Call Sam', reminder='2026-11-26T09:00', **kw) -> dict:
    """One task as mytasks.json holds it, with the fields the helper reads."""
    base = {'id': tid, 'title': title, 'status': 'open', 'reminder': reminder, 'projectId': None, 'startDate': None,
            'repeat': None, 'repeatOf': None, 'trashedAt': None, 'deletedAt': None}
    base.update(kw)
    return base


def rule(**kw) -> dict:
    """A repeat rule as the app stores it (RepeatRule)."""
    base = {'mode': 'fixed', 'unit': 'day', 'interval': 1, 'weekdays': [], 'days': [], 'month': None,
            'endCount': None, 'endDate': None, 'made': 0, 'deadlineDays': None, 'paused': False}
    base.update(kw)
    return base


def tasks(*todos, projects=()) -> dict:
    return {'app': 'mytasks', 'schema': 15, 'tables': {'todos': list(todos), 'projects': list(projects)}, 'settings': []}


class Reminders(unittest.TestCase):
    def setUp(self):
        self.list = FakeReminders()
        self.state = {}

    def sync(self, *todos, projects=(), gist='g1'):
        return rm.sync(SETTINGS, {gist: tasks(*todos, projects=projects)}, self.state, js=self.list)

    def only(self):
        (r,) = self.list.open().values()
        return r

    def test_a_task_with_a_reminder_gets_one_with_its_project_in_the_notes(self):
        self.sync(task(projectId='p1'), task('t2', reminder=None), projects=[{'id': 'p1', 'title': 'Vacation'}])
        r = self.only()
        self.assertEqual((r['title'], r['notes'], r['due'], r['rule']), ('Call Sam', 'Vacation', '2026-11-26T09:00', None))
        self.assertEqual(rm.counts(self.state), {'g1': 1})
        self.assertEqual(self.sync(task(projectId='p1'), projects=[{'id': 'p1', 'title': 'Vacation'}]), 0)  # nothing changed

    def test_a_change_changes_only_its_own_fields_and_urgent_stays(self):
        self.sync(task())
        self.only()['urgent'] = True  # marked in Reminders
        self.list.ops.clear()
        self.sync(task(title='Call Sam back', reminder='2026-11-27T10:30'))
        self.assertEqual(self.list.ops, [{'op': 'change', 'id': 'R1', 'title': 'Call Sam back', 'due': '2026-11-27T10:30'}])
        self.assertTrue(self.only()['urgent'])

    def test_completing_completes_it_and_other_endings_remove_it(self):
        for ending, how in (({'status': 'completed'}, 'complete'), ({'status': 'canceled'}, 'delete'),
                            ({'trashedAt': '2026-11-25T00:00:00.000Z'}, 'delete'), ({'reminder': None}, 'delete')):
            with self.subTest(ending=ending):
                self.setUp()
                self.sync(task())
                self.sync(task(**ending))
                self.assertEqual(self.list.ops[-1], {'op': how, 'id': 'R1'})
                self.assertEqual(self.list.open(), {})
                self.assertEqual(self.state['items'], {})
        self.setUp()
        self.sync(task())
        self.sync()  # deleted: gone from the list entirely
        self.assertEqual(self.list.ops[-1], {'op': 'delete', 'id': 'R1'})

    def test_a_task_in_a_trashed_project_has_none(self):
        self.sync(task(projectId='p1'), projects=[{'id': 'p1', 'title': 'Old', 'trashedAt': '2026-11-25T00:00:00.000Z'}])
        self.assertEqual(self.list.open(), {})

    def test_ticked_or_deleted_in_reminders_is_not_made_again_until_the_reminder_changes(self):
        self.sync(task())
        self.list.items['R1']['completed'] = True  # ticked in Reminders
        self.sync(task())
        self.sync(task())
        self.assertEqual(self.list.open(), {})
        self.assertEqual(rm.counts(self.state), {})
        self.sync(task(reminder='2026-11-28T08:00'))  # a new reminder in My Tasks
        self.assertEqual(self.only()['due'], '2026-11-28T08:00')

    def test_a_lost_pairing_finds_the_reminders_again_by_title_and_time(self):
        self.sync(task(), task('t2', title='Pay rent', reminder='2026-12-01T09:00'))
        self.state = {}  # the state file lost, or a second Mac
        self.list.ops.clear()
        self.sync(task(), task('t2', title='Pay rent', reminder='2026-12-01T09:00'))
        self.assertEqual(self.list.ops, [])
        self.assertEqual(len(self.list.open()), 2)
        self.assertEqual(rm.counts(self.state), {'g1': 2})

    def test_a_gist_not_read_this_time_keeps_its_reminders(self):
        self.sync(task(), gist='g1')
        self.sync(task('t9', title='Report'), gist='g2')
        self.assertEqual(len(self.list.open()), 2)
        self.assertEqual(rm.counts(self.state), {'g1': 1, 'g2': 1})

    def test_a_pairing_kept_for_another_list_is_set_aside(self):
        # Written by a helper still running with the old list during setup: none of its reminders is in this one.
        self.state = {'list': 'OLD', 'ticksSince': T0, 'captureSeen': ['C9'],
                      'items': {'g1:t1': {'id': 'OLD1', 'kind': 'once', 'title': 'Call Sam', 'notes': '', 'due': '2026-11-26T09:00',
                                          'rule': None, 'value': '2026-11-26T09:00', 'done': True}}}
        self.sync(task())
        self.assertEqual([r['title'] for r in self.list.open().values()], ['Call Sam'])  # made here after all
        self.assertEqual((self.state['list'], self.state['captureSeen']), (LIST, ['C9']))
        self.assertNotEqual(self.state['ticksSince'], T0)  # counting starts again from this run

    def test_a_pairing_with_no_list_named_forgets_only_what_it_took_as_deleted(self):
        self.sync(task(), task('t2', 'Pay rent', '2026-11-27T10:00'))
        rid = next(e['id'] for k, e in self.state['items'].items() if k == 'g1:t2')
        del self.list.items[rid]
        self.sync(task(), task('t2', 'Pay rent', '2026-11-27T10:00'))  # deleted in Reminders: not made again
        self.assertEqual(len(self.list.open()), 1)
        del self.state['list']  # as 1.26.0 left it
        self.sync(task(), task('t2', 'Pay rent', '2026-11-27T10:00'))
        self.assertEqual(sorted(r['title'] for r in self.list.open().values()), ['Call Sam', 'Pay rent'])  # no second Call Sam
        self.assertEqual(self.state['list'], LIST)

    def test_reminders_in_other_lists_are_left_alone(self):
        self.list.add('Call Sam', '2026-11-26T09:00', list_id='L2')
        self.sync(task())
        self.assertEqual(len(self.list.items), 2)


class Repeats(unittest.TestCase):
    def setUp(self):
        self.list = FakeReminders()
        self.state = {}

    def sync(self, *todos, projects=()):
        return rm.sync(SETTINGS, {'g1': tasks(*todos, projects=projects)}, self.state, js=self.list)

    def template(self, **kw):
        return task('tp', title='Water plants', reminder='08:00', startDate='2026-11-27', repeat=rule(**kw))

    def test_a_regular_repeat_gets_one_repeating_reminder_and_its_copies_none(self):
        copy = task('c1', title='Water plants', reminder='2026-11-26T08:00', repeatOf='tp')
        self.sync(self.template(), copy)
        (r,) = self.list.open().values()
        self.assertEqual(r['due'], '2026-11-26T08:00')  # its open copy's day comes first
        self.assertEqual(r['rule'], {'frequency': 0, 'interval': 1, 'weekdays': [], 'monthDays': [], 'months': [], 'endCount': 0, 'endDate': None})

    def test_a_copy_done_in_my_tasks_moves_the_reminder_on(self):
        copy = task('c1', title='Water plants', reminder='2026-11-26T08:00', repeatOf='tp')
        self.sync(self.template(), copy)
        self.list.ops.clear()
        self.sync(self.template(), dict(copy, status='completed'))
        self.assertEqual(self.list.ops, [{'op': 'change', 'id': 'R1', 'due': '2026-11-27T08:00'}])
        self.list.ops.clear()
        self.list.items['R1']['due'] = '2026-11-28T08:00'  # ticked ahead in Reminders
        self.sync(self.template())
        self.assertEqual(self.list.ops, [])  # never moved back

    def test_a_new_time_or_rule_changes_it_in_place(self):
        self.sync(self.template())
        self.list.ops.clear()
        self.sync(dict(self.template(), reminder='09:15'))
        self.assertEqual([op['op'] for op in self.list.ops], ['change'])
        self.assertEqual(self.list.ops[0]['due'], '2026-11-27T09:15')

    def test_pausing_removes_it_and_resuming_makes_it_again(self):
        self.sync(self.template())
        self.sync(self.template(paused=True))
        self.assertEqual(self.list.open(), {})
        self.sync(self.template())
        self.assertEqual(len(self.list.open()), 1)

    def test_stopping_the_repeat_makes_it_a_one_off(self):
        self.sync(self.template())
        self.sync(task('tp', title='Water plants', reminder='2026-11-27T08:00'))
        (r,) = self.list.open().values()
        self.assertEqual((r['rule'], r['due']), (None, '2026-11-27T08:00'))

    def test_after_completion_repeats_and_repeating_projects_have_one_per_copy(self):
        waiting = task('tp', reminder='08:00', repeat=rule(mode='afterCompletion'))
        copy = task('c1', reminder='2026-11-26T08:00', repeatOf='tp')
        in_template = task('pt', reminder='10:00', projectId='rp')
        in_copy = task('pc', title='Pack', reminder='2026-11-30T10:00', projectId='cp')
        projects = [{'id': 'rp', 'title': 'Trip', 'repeat': rule(unit='week')}, {'id': 'cp', 'title': 'Trip', 'repeatOf': 'rp'}]
        self.sync(waiting, copy, in_template, in_copy, projects=projects)
        self.assertEqual(sorted((r['title'], r['due'], r['rule']) for r in self.list.open().values()),
                         [('Call Sam', '2026-11-26T08:00', None), ('Pack', '2026-11-30T10:00', None)])

    def test_rules(self):
        def spec(**kw):
            return rm.recurrence(rule(**kw))
        self.assertEqual(spec(unit='week', interval=2, weekdays=[2, 4])['weekdays'], [{'day': 3, 'week': 0}, {'day': 5, 'week': 0}])
        last = spec(unit='month', days=[{'ordinal': -1, 'weekday': None}])
        self.assertEqual((last['frequency'], last['monthDays'], last['weekdays']), (2, [-1], []))
        self.assertEqual(spec(unit='month', days=[{'ordinal': 2, 'weekday': 2}])['weekdays'], [{'day': 3, 'week': 2}])
        yearly = spec(unit='year', month=3, days=[{'ordinal': 15, 'weekday': None}])
        self.assertEqual((yearly['frequency'], yearly['months'], yearly['monthDays']), (3, [3], [15]))
        self.assertEqual(spec(endCount=5, made=2)['endCount'], 3)  # the copies still to come
        self.assertIsNone(spec(endCount=5, made=5))
        self.assertEqual(spec(endDate='2027-01-31')['endDate'], '2027-01-31')
        self.assertIsNone(spec(unit='fortnight'))


class Ticks(unittest.TestCase):
    """FR-21.11: reminders ticked in Reminders are kept as ticks for their gist's ticks.json."""

    def setUp(self):
        self.list = FakeReminders()
        self.state = {}

    def sync(self, *todos, now, gist='g1'):
        return rm.sync(SETTINGS, {gist: tasks(*todos)}, self.state, js=self.list, now=now)

    def template(self, **kw):
        return task(TEMPLATE, title='Water plants', reminder='08:00', startDate='2026-11-27', repeat=rule(), **kw)

    def test_the_first_run_sends_nothing_ticked_before_it(self):
        old = self.list.add('Call Sam', '2026-11-26T09:00')
        self.list.tick(old, '2026-11-24T10:00:00.000Z')
        self.sync(task(), now=T0)
        self.assertEqual(self.state['ticksSince'], T0)
        self.assertEqual(rm.ticks_for(self.state, 'g1'), [])

    def test_a_one_off_ticked_is_sent_until_its_task_is_closed(self):
        self.sync(task(), now=T0)
        self.list.tick('R1', T1)
        self.sync(task(), now=T2)
        self.assertEqual(rm.ticks_for(self.state, 'g1'), [{'task': 't1', 'at': T1}])
        self.assertEqual(rm.waiting(self.state), {'g1': 1})
        self.assertEqual(self.list.open(), {})  # not made again
        self.sync(task(), now=T3)
        self.assertEqual(len(rm.ticks_for(self.state, 'g1')), 1)  # read once, kept while the task is open
        self.sync(task(status='completed'), now=T3)  # the app applied it
        self.assertEqual(rm.ticks_for(self.state, 'g1'), [])

    def test_a_tick_is_dropped_when_its_task_is_trashed_or_gone_or_after_30_days(self):
        for todos, now in (((task(trashedAt=T2),), T3), ((), T3), ((task(),), '2026-12-26T17:00:00.000Z')):
            with self.subTest(todos=todos, now=now):
                self.setUp()
                self.sync(task(), now=T0)
                self.list.tick('R1', T1)
                self.sync(task(), now=T2)
                self.sync(*todos, now=now)
                self.assertEqual(rm.ticks_for(self.state, 'g1'), [])

    def test_a_repeating_tick_names_the_template_and_its_day_until_that_copy_is_closed(self):
        self.sync(self.template(), now=T0)
        self.list.tick('R1', T1)
        self.sync(self.template(), now=T2)
        self.assertEqual(rm.ticks_for(self.state, 'g1'), [{'task': TEMPLATE, 'at': T1, 'day': '2026-11-27'}])
        copy = task(COPY, title='Water plants', reminder='2026-11-27T08:00', repeatOf=TEMPLATE)
        self.sync(self.template(), copy, now=T3)  # the copy, still open, keeps it
        self.assertEqual(len(rm.ticks_for(self.state, 'g1')), 1)
        self.sync(self.template(), dict(copy, status='completed'), now=T3)
        self.assertEqual(rm.ticks_for(self.state, 'g1'), [])

    def test_a_copys_own_reminder_is_found_by_its_id(self):
        copy = task('c1', title='Water plants', reminder='2026-11-27T08:00', repeatOf='tp')  # an after-completion copy
        self.sync(copy, now=T0)
        self.list.tick('R1', T1)
        self.sync(copy, now=T2)
        self.assertEqual(rm.ticks_for(self.state, 'g1'), [{'task': 'c1', 'at': T1}])

    def test_reminders_the_helper_completed_or_didnt_make_are_not_ticks(self):
        self.sync(task(), now=T0)
        self.sync(task(status='completed'), now=T1)  # completed in My Tasks: the helper completes the reminder
        stranger = self.list.add('Buy milk', '2026-11-26T09:00')
        self.list.tick(stranger, T2)
        self.sync(task(status='completed'), now=T3)
        self.assertEqual(self.state['ticks'], {})

    def test_copy_ids_match_the_app(self):
        self.assertEqual(rm.copy_id(TEMPLATE, '2026-11-27'), COPY)


def weekly(*days, week=0, **kw):
    """An EKRecurrenceRule as REMINDERS_JS reads it: weekly on `days` (1 Sunday to 7 Saturday)."""
    base = {'frequency': 1, 'interval': 1, 'weekdays': [{'day': d, 'week': week} for d in days], 'monthDays': [],
            'months': [], 'other': 0, 'endCount': 0, 'endDate': None}
    base.update(kw)
    return base


class Capture(unittest.TestCase):
    """Adding tasks with Siri (FR-21.12): the capture list read into inbox.json's entries."""

    def setUp(self):
        self.list = FakeReminders()
        self.state = {}

    def capture(self, *todos):
        return rm.capture(CAPTURING, tasks(*todos), self.state, js=self.list)

    def test_rules_read_back(self):
        due = '2026-12-07T19:00'  # a Monday
        self.assertIsNone(rm.repeat_rule([], due))
        self.assertEqual(rm.repeat_rule([weekly(2)], due), rule(unit='week', weekdays=[1]))  # Siri's "every Monday"
        self.assertEqual(rm.repeat_rule([weekly()], '2026-12-09'), rule(unit='week', weekdays=[3]))  # no days: the due date's
        self.assertEqual(rm.repeat_rule([weekly(frequency=0, interval=3)], due), rule(unit='day', interval=3))
        self.assertEqual(rm.repeat_rule([weekly(frequency=2, monthDays=[15])], due),
                         rule(unit='month', days=[{'ordinal': 15, 'weekday': None}]))
        self.assertEqual(rm.repeat_rule([weekly(3, week=2, frequency=2)], due), rule(unit='month', days=[{'ordinal': 2, 'weekday': 2}]))
        self.assertEqual(rm.repeat_rule([weekly(frequency=2, monthDays=[-1])], due), rule(unit='month', days=[{'ordinal': -1, 'weekday': None}]))
        self.assertEqual(rm.repeat_rule([weekly(frequency=3)], due), rule(unit='year', days=[{'ordinal': 7, 'weekday': None}], month=12))
        self.assertEqual(rm.repeat_rule([weekly(2, endCount=5)], due), rule(unit='week', weekdays=[1], endCount=5))
        self.assertEqual(rm.repeat_rule([weekly(2, endDate='2027-01-31')], due), rule(unit='week', weekdays=[1], endDate='2027-01-31'))
        for odd in ([weekly(2), weekly(3)], [weekly(2, other=1)], [weekly(2, week=1)], [weekly(2, frequency=2)],
                    [weekly(frequency=3, months=[3, 6])], [weekly(frequency=0, monthDays=[1])]):
            self.assertIs(rm.repeat_rule(odd, due), False)
        self.assertIs(rm.repeat_rule([weekly(2)], None), False)  # a repeat with no date

    def test_entries_for_whats_waiting(self):
        a = self.list.siri('Buy milk', created=T1)
        self.list.siri('Call', '2026-12-07T08:00', notes='Sam', url='https://example.com/x', created=T0)
        self.list.siri('Take out the trash', '2026-12-07T19:00', rules=[weekly(2)], created=T2)
        self.list.siri('Pay rent', '2026-12-11', created=T3)
        self.list.siri('At home', location=True)
        self.list.siri('Odd repeat', '2026-12-07', rules=[weekly(2, other=1)])
        self.list.add('The helper\'s own', '2026-12-07T08:00')  # another list: never read
        got = self.capture()
        self.assertEqual([e['title'] for e in got], ['Call', 'Buy milk', 'Take out the trash', 'Pay rent'])  # oldest first
        call, milk, trash, rent = got
        self.assertEqual(milk, {'id': rm.capture_id({'id': a, 'ext': f'X{a}'}), 'title': 'Buy milk', 'notes': '', 'at': T1})
        self.assertEqual((call['notes'], call['date'], call['time']), ('Sam\nhttps://example.com/x', '2026-12-07', '08:00'))
        self.assertEqual((trash['time'], trash['repeat']), ('19:00', rule(unit='week', weekdays=[1])))
        self.assertEqual((rent['date'], 'time' in rent), ('2026-12-11', False))
        self.assertEqual(self.list.ops, [])  # nothing taken in yet, nothing deleted

    def test_taken_in_or_deleted_in_the_gist_deletes_the_reminder(self):
        milk = self.list.siri('Buy milk', ext=SIRI)
        rent = self.list.siri('Pay rent')
        kept = self.list.siri('Call Sam')
        rent_id = rm.capture_id({'id': rent, 'ext': f'X{rent}'})
        self.assertEqual(sorted(e['title'] for e in rm.capture(CAPTURING, None, self.state, js=self.list)),
                         ['Buy milk', 'Call Sam', 'Pay rent'])  # the gist not read: nothing deleted
        got = self.capture(task(SIRI_TASK, 'Buy milk', None), {'id': rent_id, 'deletedAt': T1, 'modifiedAt': T1})
        self.assertEqual([e['title'] for e in got], ['Call Sam'])
        self.assertEqual(sorted(self.list.open(CAPTURE)), [kept])
        self.assertNotIn(milk, self.list.items)

    def test_reminders_seen_at_setup_are_left_alone(self):
        old = self.list.siri('Already there')
        self.state['captureSeen'] = [old, 'gone']
        self.assertEqual(self.capture(), [])
        self.assertEqual(self.state['captureSeen'], [old])  # one no longer in the list is forgotten
        self.assertIn(old, self.list.open(CAPTURE))

    def test_capture_ids_match_the_app(self):
        self.assertEqual(rm.capture_id({'id': 'local', 'ext': SIRI}), SIRI_TASK)
        self.assertEqual(rm.capture_id({'id': SIRI, 'ext': ''}), SIRI_TASK)  # no iCloud id: the local one


class Setup(unittest.TestCase):
    def ask(self, *answers):
        replies = iter(answers)
        self.prompts = []
        return lambda prompt: self.prompts.append(prompt) or next(replies)

    def test_choosing_the_list(self):
        fake = FakeReminders()
        with mock.patch('builtins.print'):
            self.assertEqual(rm.choose_list(self.ask(''), js=fake), {'list': LIST, 'title': 'My Tasks Reminders'})  # Enter: the one already there
            self.assertIn('Enter to use your list "My Tasks Reminders"', self.prompts[0])
            self.assertEqual(rm.choose_list(self.ask('9', '2'), js=fake), {'list': 'L2', 'title': 'Groceries'})
            self.assertIsNone(rm.choose_list(self.ask('0'), js=fake))
            del fake.lists[LIST]
            choice = rm.choose_list(self.ask(''), js=fake)
            self.assertIn('a number from the list above, Enter to make a new list named "My Tasks Reminders", or 0 for none', self.prompts[0])
        self.assertEqual(rm.make_list(choice, js=fake), {'list': 'L9', 'title': 'My Tasks Reminders'})  # made only now

    def test_setup_again_keeps_the_list_on_enter(self):
        fake = FakeReminders()
        fake.lists['L3'] = 'Reminders'
        mine = {'list': 'L3', 'title': 'Reminders'}
        with mock.patch('builtins.print'):
            self.assertEqual(rm.choose_list(self.ask(''), js=fake, current=mine), mine)  # Enter keeps it
            self.assertIn('Enter to keep your list "Reminders"', self.prompts[0])
            self.assertEqual(rm.choose_list(self.ask('1'), js=fake, current=mine), {'list': LIST, 'title': 'My Tasks Reminders'})
            self.assertEqual(len(self.prompts), 1)  # only the list is asked
            gone = {'list': 'GONE', 'title': 'Old'}  # a list deleted since: as a first setup
            self.assertEqual(rm.choose_list(self.ask(''), js=fake, current=gone), {'list': LIST, 'title': 'My Tasks Reminders'})
        self.assertEqual(fake.ops, [])  # nothing touched in any list

    def test_adding_tasks_with_siri(self):
        fake = FakeReminders()
        gists = [{'id': 'g1', 'name': 'Home'}, {'id': 'g2', 'name': 'Work'}]
        helper = {'list': LIST, 'title': 'My Tasks Reminders'}
        with mock.patch('builtins.print'):
            self.assertIsNone(rm.choose_capture(helper, gists, self.ask(''), js=fake))  # No by default
            self.assertNotIn('L9', fake.lists)
            got = rm.choose_capture(helper, gists, self.ask('y', '3', '2'), js=fake)
        self.assertEqual(fake.lists['L9'], 'My Tasks')
        self.assertEqual(got, {'list': 'L9', 'title': 'My Tasks', 'gist': 'g2', 'seen': []})
        fake.siri('Already there', list_id='L9')
        with mock.patch('builtins.print'):
            got = rm.choose_capture(helper, gists[:1], self.ask('y'), js=fake)  # one gist: not asked; nothing asked about what's there
        self.assertEqual((got['seen'], len(self.prompts)), ([], 1))

    def test_a_helper_list_called_my_tasks_is_named_not_renamed(self):
        fake = FakeReminders()
        fake.lists[LIST] = 'My Tasks'
        before = dict(fake.lists)
        with mock.patch('builtins.print') as shown:
            self.assertIsNone(rm.choose_capture({'list': LIST, 'title': 'My Tasks'}, [{'id': 'g1', 'name': 'Home'}],
                                                self.ask('y'), js=fake))
        said = ' '.join(str(c.args[0]) for c in shown.call_args_list)
        self.assertIn('In Reminders, rename that list', said)
        self.assertEqual(fake.lists, before)  # nothing renamed or made
        self.assertEqual(fake.ops, [])


    def test_access_messages(self):
        for status, words in ((rm.NOT_ASKED, "prompt wasn't answered"), (2, 'Privacy & Security > Reminders')):
            run = mock.Mock(return_value=mock.Mock(returncode=0, stdout=json.dumps({'status': status}), stderr=''))
            with self.assertRaisesRegex(rm.RemindersError, words):
                rm.run_js({'action': 'lists'}, run=run)
        run = mock.Mock(return_value=mock.Mock(returncode=0, stdout=json.dumps({'status': rm.FULL_ACCESS, 'missingList': True}), stderr=''))
        with self.assertRaisesRegex(rm.RemindersError, 'Run setup again'):
            rm.run_js({'action': 'read', 'list': LIST}, run=run)
        self.assertIn('requestFullAccessToRemindersWithCompletion', rm.REMINDERS_JS)

    def test_request_on_standard_input(self):
        request = {'action': 'apply', 'ops': [{'op': 'create', 'title': 'Say "hi"\u2028\nline 2 \U0001F600 */ </script>'}]}
        run = mock.Mock(return_value=mock.Mock(returncode=0, stdout=json.dumps({'status': rm.FULL_ACCESS}), stderr=''))
        rm.run_js(request, run=run)
        args, kwargs = run.call_args
        self.assertEqual(args[0], ['osascript', '-l', 'JavaScript', '-'])  # nothing on the command line
        first, rest = kwargs['input'].split('\n', 1)
        self.assertEqual(rest, rm.REMINDERS_JS)
        self.assertTrue(first.startswith('const REQUEST = ') and first.endswith(';'))
        self.assertTrue(first.isascii())
        self.assertEqual(json.loads(first[len('const REQUEST = '):-1]), request)
        self.assertIn('const req = REQUEST;', rm.REMINDERS_JS)


class WithTheCalendar(unittest.TestCase):
    """calendar_sync.py: the mark in calendar.json, the tasks read, a Reminders problem kept apart."""

    def setUp(self):
        self.config = {'gists': [{'id': 'g1', 'salt': SALT, 'name': 'Home', 'calendars': ['work']}], 'months': 1,
                       'reminders': SETTINGS}
        self.keys = {'g1': cs.derive_key(PASSPHRASE, SALT)}
        self.gh = FakeGitHub()
        env = cs.seal(self.keys['g1'], SALT, json.dumps(tasks(task())), '2026-11-25T00:00:00.000Z')
        self.gh.gists['g1'][cs.TASKS_FILE] = json.dumps(dict(env, app='mytasks'))
        self.list, self.state, self.pairing = FakeReminders(), {}, {}

    def sync(self, remind=None):
        return cs.sync_once(self.config, self.keys, self.gh, self.state, read=lambda days: raw(event()), today=TODAY,
                            reminder_state=self.pairing, remind=remind or self.list)

    def calendar(self):
        env = cs.parse_envelope(self.gh.gists['g1'][cs.CALENDAR_FILE], cs.ENVELOPE_APP)
        return json.loads(cs.unseal(self.keys['g1'], env))

    def test_the_mark_and_the_reminders(self):
        self.sync()
        self.assertIs(self.calendar()['reminders'], True)
        self.assertEqual(len(self.list.open()), 1)
        self.assertIsNone(self.state['remindersError'])
        with mock.patch.object(cs, 'running_pid', return_value=None):
            lines = cs.status_lines(self.config, self.state, self.pairing)
        self.assertIn(f'Reminders: in the list "My Tasks Reminders", last change {self.pairing["lastSync"]}.', lines)
        self.assertIn('Adding tasks with Siri: off. Run setup again to switch it on.', lines)
        self.assertTrue(any(line.endswith(', 1 reminder') for line in lines))
        del self.config['reminders']
        self.sync()
        self.assertNotIn('reminders', self.calendar())  # off: the field hides again

    def ticks(self):
        env = cs.parse_envelope(self.gh.gists['g1'][cs.TICKS_FILE], cs.TICKS_APP)
        return json.loads(cs.unseal(self.keys['g1'], env))

    def test_ticks_json_is_written_once_there_is_a_tick_and_again_only_when_they_change(self):
        self.sync()
        self.assertNotIn(cs.TICKS_FILE, self.gh.gists['g1'])  # nothing ticked yet: no file
        self.list.tick('R1', '2999-01-01T00:00:00.000Z')  # after the first run's start
        self.sync()
        self.assertEqual(self.ticks(), {'format': 1, 'ticks': [{'task': 't1', 'at': '2999-01-01T00:00:00.000Z'}]})
        self.assertIsNone(cs.parse_envelope(self.gh.gists['g1'][cs.TICKS_FILE], cs.ENVELOPE_APP))  # never a calendar file
        written = self.gh.gists['g1'][cs.TICKS_FILE]
        self.sync()
        self.assertEqual(self.gh.gists['g1'][cs.TICKS_FILE], written)  # unchanged: not written again
        with mock.patch.object(cs, 'running_pid', return_value=None):
            lines = cs.status_lines(self.config, self.state, self.pairing)
        self.assertTrue(any(line.endswith(', 1 tick waiting for My Tasks') for line in lines))

    def test_ticks_fixture(self):
        """The shared file: the helper still writes it byte for byte."""
        payload = {'format': 1, 'ticks': [{'task': 't1', 'at': '2026-11-25T17:05:00.000Z'},
                                          {'task': TEMPLATE, 'at': '2026-11-25T17:06:00.000Z', 'day': '2026-11-27'}]}
        env = cs.seal(self.keys['g1'], SALT, json.dumps(payload, separators=(',', ':')), '2026-11-25T17:10:00.000Z',
                      iv=IV, app=cs.TICKS_APP)
        with open(TICKS_FIXTURE, encoding='utf-8') as f:
            self.assertEqual(json.load(f), env)

    def inbox(self):
        env = cs.parse_envelope(self.gh.gists['g1'][cs.INBOX_FILE], cs.INBOX_APP)
        return json.loads(cs.unseal(self.keys['g1'], env))

    def test_inbox_json_carries_whats_waiting_and_changes_daily(self):
        self.sync()
        self.assertNotIn(cs.INBOX_FILE, self.gh.gists['g1'])  # capture off: no file
        self.config['capture'] = CAPTURING
        milk = self.list.siri('Buy milk', ext=SIRI)
        with mock.patch.object(cs, 'this_mac', return_value='Michaels-Mini'):
            self.sync()
            first = self.inbox()
            self.assertEqual({k: first[k] for k in ('format', 'list', 'mac', 'day')},
                             {'format': 1, 'list': 'My Tasks', 'mac': 'Michaels-Mini', 'day': TODAY.isoformat()})
            self.assertEqual([e['id'] for e in first['entries']], [SIRI_TASK])
            written = self.gh.gists['g1'][cs.INBOX_FILE]
            self.sync()
            self.assertEqual(self.gh.gists['g1'][cs.INBOX_FILE], written)  # unchanged: not written again
            cs.sync_once(self.config, self.keys, self.gh, self.state, read=lambda days: raw(event()),
                         today=TODAY + dt.timedelta(days=1), reminder_state=self.pairing, remind=self.list)
            self.assertEqual(self.inbox()['day'], (TODAY + dt.timedelta(days=1)).isoformat())  # written daily
            with mock.patch.object(cs, 'running_pid', return_value=None):
                lines = cs.status_lines(self.config, self.state, self.pairing)
            self.assertIn('Adding tasks with Siri: from the list "My Tasks" into Home, 1 reminder waiting.', lines)
            env = cs.seal(self.keys['g1'], SALT, json.dumps(tasks(task(), task(SIRI_TASK, 'Buy milk', None))), T1)
            self.gh.gists['g1'][cs.TASKS_FILE] = json.dumps(dict(env, app='mytasks'))  # the app took it in
            self.sync()
        self.assertNotIn(milk, self.list.items)
        self.assertEqual(self.inbox()['entries'], [])
        self.assertIsNone(self.state['captureError'])

    def test_another_mac_taking_captures_in(self):
        gist = {'id': 'g1', 'passphrase': PASSPHRASE}
        self.assertIsNone(cs.other_mac(self.gh, gist, TODAY))  # no file yet
        self.config['capture'] = CAPTURING
        with mock.patch.object(cs, 'this_mac', return_value='Office-Mac'):
            self.sync()
        with mock.patch.object(cs, 'this_mac', return_value='Michaels-Mini'):
            self.assertEqual(cs.other_mac(self.gh, gist, TODAY), 'Office-Mac')
            self.assertIsNone(cs.other_mac(self.gh, gist, TODAY + dt.timedelta(days=cs.OTHER_MAC_DAYS + 1)))  # stopped long ago
        with mock.patch.object(cs, 'this_mac', return_value='Office-Mac'):
            self.assertIsNone(cs.other_mac(self.gh, gist, TODAY))  # this Mac itself

    def test_inbox_fixture(self):
        """The shared file: the helper still writes it byte for byte."""
        payload = {'format': 1, 'list': 'My Tasks', 'mac': 'Michaels-Mini', 'day': '2026-12-06', 'entries': [
            {'id': SIRI_TASK, 'title': 'Buy milk', 'notes': '', 'at': T0},
            {'id': rm.capture_id({'id': 'R2', 'ext': 'E2'}), 'title': 'Take out the trash', 'notes': 'https://example.com',
             'at': T1, 'date': '2026-12-07', 'time': '19:00', 'repeat': rule(unit='week', weekdays=[1])}]}
        env = cs.seal(self.keys['g1'], SALT, json.dumps(payload, separators=(',', ':')), '2026-12-06T17:10:00.000Z',
                      iv=IV, app=cs.INBOX_APP)
        if os.environ.get('WRITE_FIXTURES'):
            with open(INBOX_FIXTURE, 'w', encoding='utf-8') as f:
                json.dump(env, f, indent=2)
                f.write('\n')
        with open(INBOX_FIXTURE, encoding='utf-8') as f:
            self.assertEqual(json.load(f), env)

    def test_a_reminders_problem_leaves_the_calendar_alone(self):
        def broken(request):
            raise rm.RemindersError('No Reminders access.')
        self.assertEqual(self.sync(broken), 1)
        self.assertEqual(self.state['remindersError'], 'No Reminders access.')
        self.assertIsNone(self.state['gists']['g1']['error'])

    def test_an_older_download_without_reminders_py_says_so(self):
        with mock.patch.object(cs, 'reminders', None):
            self.sync()
        self.assertEqual(self.state['remindersError'], cs.NO_REMINDERS_FILE)


if __name__ == '__main__':
    unittest.main()


class EarlyKeys(unittest.TestCase):
    """Setup throws away keys pressed while it was busy, so a Return typed early can't answer the next question."""

    def test_a_terminal_is_flushed_before_each_question(self):
        tty = mock.Mock(isatty=lambda: True, fileno=lambda: 7)
        with mock.patch.object(cs.termios, 'tcflush') as flush:
            cs.flush_typed(tty)
        flush.assert_called_once_with(7, cs.termios.TCIFLUSH)

    def test_piped_answers_are_kept(self):
        with mock.patch.object(cs.termios, 'tcflush') as flush:
            cs.flush_typed(io.StringIO('1\n'))
        flush.assert_not_called()

    def test_every_question_goes_through_ask(self):
        with mock.patch.object(cs, 'flush_typed') as flush, mock.patch('builtins.input', return_value='2'), \
                mock.patch.object(cs.getpass, 'getpass', return_value='secret'):
            self.assertEqual(cs.ask('Months ahead: '), '2')
            self.assertEqual(cs.ask_hidden('Passphrase: '), 'secret')
        self.assertEqual(flush.call_count, 2)
        for fn in (cs.choose, cs.pick_calendars):
            self.assertIs(fn.__defaults__[-1], cs.ask)
        self.assertIs(cs.open_gists.__defaults__[-1], cs.ask_hidden)
