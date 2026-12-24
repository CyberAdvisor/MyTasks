/**
 * calendar.json (FR-21.2): the app decrypts what the Mac's calendar helper
 * writes. helper/testdata/calendar-envelope.json was written by
 * helper/calendar_sync.py, whose own tests check it still writes that file
 * byte for byte; here the app's own crypto.ts opens it with the same
 * passphrase.
 */
import { describe, expect, it } from 'vitest';
import fixture from '../helper/testdata/calendar-envelope.json?raw';
import marker from '../helper/testdata/calendar-setup-marker.json?raw';
import { deriveKey, KDF_ITERATIONS, parseEnvelope, seal, unseal, type Envelope } from '../src/lib/sync/crypto';
import resyncFixture from '../helper/testdata/resync-envelope.json?raw';
import { readResync, resyncState, sealResync } from '../src/lib/reminders/resync';
import { readCalendar } from '../src/lib/calendar/events';
import { isSetupMarker } from '../src/lib/calendar/calendar';
import status from '../helper/testdata/helper-status.json?raw';
import { downLine, helperDownFrom, helperNotices, readHelperStatus, STALE_HOURS, OLD_HELPER_DAYS, OUTDATED, UPDATE_AVAILABLE } from '../src/lib/calendar/helperStatus';

describe('calendar.json from the helper', () => {
  it('decrypts with the gist passphrase and holds the events with their details', async () => {
    const env = JSON.parse(fixture) as Envelope & { app: string };
    expect(env.app).toBe('mytasks-calendar');
    expect(env.kdf.iterations).toBe(KDF_ITERATIONS);
    const key = await deriveKey('correct horse battery staple', env.kdf.salt);
    const payload = JSON.parse(await unseal(key, env));
    expect(payload.format).toBe(1);
    expect(payload.calendars.map((c: { title: string }) => c.title)).toEqual(['Work', 'Home']);
    const [review, dayOff] = payload.events;
    expect(review).toMatchObject({ title: 'Design review', allDay: false, location: 'Room 4', repeat: 'Every 2 weeks on Tue, Thu' });
    expect(new Date(review.start).toISOString()).toBe(review.start);
    expect(dayOff).toMatchObject({ title: 'Day off', allDay: true, start: '2026-11-20', end: '2026-11-20' });
  });

  it('passes the app\'s envelope checks as the calendar file, never as the task list', async () => {
    expect(parseEnvelope(fixture, 'mytasks-calendar')).not.toBeNull();
    expect(parseEnvelope(fixture)).toBeNull();
  });

  it('reads as calendar data, every event kept', async () => {
    const env = parseEnvelope(fixture, 'mytasks-calendar')!;
    const payload = JSON.parse(await unseal(await deriveKey('correct horse battery staple', env.kdf.salt), env));
    const data = readCalendar(payload)!;
    expect(data.events).toHaveLength(payload.events.length);
    expect(data.calendars.map((c) => c.color)).toEqual(payload.calendars.map((c: { color: string }) => c.color));
  });

  it('refuses a wrong passphrase', async () => {
    const env = JSON.parse(fixture) as Envelope;
    await expect(unseal(await deriveKey('a different passphrase', env.kdf.salt), env)).rejects.toThrow();
  });

  it('reads the helper\'s marker for a gist it has no passphrase for (FR-21.8), and nothing else as one', () => {
    expect(isSetupMarker(marker)).toBe(true);
    expect(parseEnvelope(marker, 'mytasks-calendar')).toBeNull();
    expect(isSetupMarker(fixture)).toBe(false);
    expect(isSetupMarker(JSON.stringify({ ...JSON.parse(marker), app: 'mytasks' }))).toBe(false);
    expect(isSetupMarker('not json')).toBe(false);
  });
});

describe('helper.json: how the helper is doing (1.28.0)', () => {
  const checked = Date.parse('2026-12-11T15:00:00.000Z');
  const at = (hours: number) => new Date(checked + hours * 3_600_000);

  it('reads the helper\'s file and puts each code into words with a step', () => {
    const s = readHelperStatus(status);
    expect(s).toEqual({
      checkedAt: '2026-12-11T15:00:00.000Z',
      problems: ['passphrase', 'reminders-access'],
      checkIn: 30,
      resync: { requestedAt: '2026-12-11T15:42:00.000Z', doneAt: '2026-12-11T15:50:00.000Z' },
    });
    const notices = helperNotices(s, at(1));
    expect(notices.map((n) => n.line)).toEqual(['Mac helper needs the new passphrase', 'Mac helper: no Reminders access']);
    expect(notices[1].text).toContain('System Settings › Privacy & Security › Reminders');
    // Paused by a passphrase change: what that means for reminders already in Apple Reminders (1.28.0).
    expect(notices[0].text).toContain('some may still ring for tasks you’ve completed or changed since, and the Reminder field is hidden');
    expect(helperNotices({ checkedAt: s!.checkedAt, problems: ['from-a-later-helper'] }, at(1))[0].text).toContain('Update My Tasks');
    expect(helperNotices({ checkedAt: s!.checkedAt, checkIn: 30, problems: [] }, at(1))).toEqual([]);
    expect(helperNotices(null, at(1000))).toEqual([]); // no helper, or none that writes events: nothing said
    // Recent events but no helper.json: a helper from before 1.28.0 is running, and is asked to be updated (1.28.1).
    const written = (days: number) => new Date(checked - days * 86_400_000).toISOString();
    expect(helperNotices(null, at(0), written(1))).toEqual([OUTDATED]);
    expect(OUTDATED).toMatchObject({ line: 'Mac helper needs updating', hash: 'update' });
    expect(OUTDATED.text).toContain('Running setup alone doesn’t update it'); // 1.28.2: setup reuses the old files
    expect(helperNotices(null, at(0), written(OLD_HELPER_DAYS + 1))).toEqual([]); // events long unchanged: a helper long gone
    expect(helperNotices({ checkedAt: s!.checkedAt, checkIn: 30, problems: [] }, at(1), written(1))).toEqual([]); // an up-to-date helper
    // One that reports but doesn't say how often (1.28.0 to 1.30.0): an update is available, after any problem (1.31.1).
    expect(helperNotices({ checkedAt: s!.checkedAt, problems: ['calendar-access'] }, at(1)).map((n) => n.line)).toEqual(['Mac helper: no calendar access', UPDATE_AVAILABLE.line]);
    expect(UPDATE_AVAILABLE.hash).toBe('update');
  });

  it('says the helper has gone quiet only after STALE_HOURS, naming the likely causes', () => {
    const s = { checkedAt: '2026-12-11T15:00:00.000Z', problems: [] };
    expect(helperNotices(s, at(STALE_HOURS))).toEqual([UPDATE_AVAILABLE]);
    const [quiet] = helperNotices(s, at(STALE_HOURS + 1));
    expect(quiet.line).toMatch(/^Mac helper quiet since /);
    expect(quiet.text).toMatch(/asleep or off.*token may have expired or the helper stopped/);
  });

  it('takes a helper that says how often it checks in as quiet after two missed check-ins, by when the sync read it (1.31.0)', () => {
    const s = { checkedAt: '2026-12-11T15:00:00.000Z', checkIn: 30, problems: [] };
    expect(helperDownFrom(s, at(1))).toBeNull();
    expect(helperDownFrom(s, at(1.1))).toEqual({ kind: 'quiet', at: s.checkedAt });
    // Read in time, then the device was offline for a day: nothing to say about the helper.
    expect(helperNotices(s, at(24), null, at(0.5))).toEqual([]);
    expect(helperNotices(s, at(2))[0].line).toMatch(/^Mac helper quiet since (today|yesterday) at /);
    // Ended by a changed passphrase: that's the notice, not that it's quiet.
    expect(helperNotices({ ...s, problems: ['passphrase'] }, at(5)).map((n) => n.line)).toEqual(['Mac helper needs the new passphrase']);
  });

  it('says a stopped helper is stopped at once, and what it means for what\'s in use (1.31.0)', () => {
    const s = { checkedAt: '2026-12-11T15:00:00.000Z', checkIn: 30, problems: ['stopped'] };
    const notices = helperNotices(s, at(0.1));
    expect(notices).toHaveLength(1);
    expect(notices[0].line).toMatch(/^Mac helper stopped /);
    expect(notices[0].text).toContain('run its shortcut, My Tasks Calendar');
    const line = (kind: 'stopped' | 'quiet', events: boolean, reminders: boolean) => downLine({ kind, at: s.checkedAt }, { events, reminders }, at(0.1));
    expect(line('stopped', true, true)).toMatch(/^Mac helper stopped .+: new and changed reminders won’t alert you yet, and calendar events may be out of date\.$/);
    expect(line('quiet', false, true)).toMatch(/^Mac asleep or helper stopped since .+: new and changed reminders won’t alert you yet\.$/);
    expect(line('quiet', true, false)).toMatch(/: calendar events may be out of date\.$/);
    expect(line('quiet', false, false)).toBeNull();
  });

  it('refuses a file that doesn\'t fit, field by field', () => {
    const good = JSON.parse(status) as Record<string, unknown>;
    for (const bad of [
      'not JSON',
      JSON.stringify({ ...good, app: 'mytasks-calendar' }),
      JSON.stringify({ ...good, format: 2 }),
      JSON.stringify({ ...good, checkedAt: 'yesterday' }),
      JSON.stringify({ ...good, checkIn: 0 }),
      JSON.stringify({ ...good, checkIn: '30' }),
      JSON.stringify({ ...good, problems: 'passphrase' }),
      JSON.stringify({ ...good, problems: [''] }),
      JSON.stringify({ ...good, problems: ['x'.repeat(41)] }),
      JSON.stringify({ ...good, problems: Array(11).fill('unexpected') }),
      JSON.stringify({ ...good, resync: null }),
      JSON.stringify({ ...good, resync: { requestedAt: '2026-12-11T15:42:00.000Z', doneAt: 'later' } }),
    ]) {
      expect(readHelperStatus(bad)).toBeNull();
    }
    expect(readHelperStatus(null)).toBeNull();
  });
});

describe('resync.json: Resync Reminders (1.28.0)', () => {
  it('writes the request the helper reads, reads it back, and says where it stands', async () => {
    const env = parseEnvelope(resyncFixture, 'mytasks-resync')!;
    const config = { key: await deriveKey('correct horse battery staple', env.kdf.salt), salt: env.kdf.salt, iterations: KDF_ITERATIONS };
    // The helper's fixture (helper/test_reminders.py reads the same file) reads here.
    await expect(readResync(config, resyncFixture)).resolves.toBe('2026-12-11T15:42:00.000Z');
    // What the app writes reads back the same way, in the same envelope.
    const mine = await sealResync(config, '2026-12-11T16:00:00.000Z');
    expect(Object.keys(JSON.parse(mine))).toEqual(Object.keys(JSON.parse(resyncFixture)));
    await expect(readResync(config, mine)).resolves.toBe('2026-12-11T16:00:00.000Z');
    for (const bad of [null, '{"app":"mytasks-resync"}', await seal(config.key, config, JSON.stringify({ format: 1, requestedAt: 'now' }), '2026-12-11T16:00:00.000Z', 'mytasks-resync').then(JSON.stringify)]) {
      await expect(readResync(config, bad)).resolves.toBeNull();
    }
    const helper = readHelperStatus(status)!;
    expect(resyncState(null, helper)).toEqual({ kind: 'none' });
    expect(resyncState('2026-12-11T15:42:00.000Z', helper)).toEqual({ kind: 'done', at: '2026-12-11T15:50:00.000Z' });
    expect(resyncState('2026-12-11T16:00:00.000Z', helper)).toEqual({ kind: 'waiting', at: '2026-12-11T16:00:00.000Z' });
  });
});
