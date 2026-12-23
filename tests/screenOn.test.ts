/** The screen stays on while a task is open: asking for the browser's wake lock and letting it go. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDLE_MINUTES, keepScreenOn } from '../src/lib/pwa/screenOn';

/** The locks given out, oldest first. */
let locks: { released: boolean; release: () => Promise<void> }[];
let request: ReturnType<typeof vi.fn>;
let stop: () => void;

const held = () => locks.filter((l) => !l.released).length;
const settle = () => vi.advanceTimersByTimeAsync(0);
const wait = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * 60_000);
const touch = () => window.dispatchEvent(new Event('pointerdown'));

function give() {
  const lock = {
    released: false,
    release: async () => {
      lock.released = true;
    },
  };
  locks.push(lock);
  return lock;
}

beforeEach(() => {
  vi.useFakeTimers();
  locks = [];
  request = vi.fn(async () => give());
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  stop = () => {};
});

afterEach(() => {
  stop();
  Reflect.deleteProperty(navigator, 'wakeLock');
  vi.useRealTimers();
});

describe('keepScreenOn', () => {
  it('holds one lock until stopped, then ignores touches', async () => {
    stop = keepScreenOn();
    touch(); // while the browser is still answering the first request
    await settle();
    expect(held()).toBe(1);
    stop();
    touch();
    await settle();
    expect(held()).toBe(0);
  });

  it('lets go of a lock that arrives after the card closed', async () => {
    keepScreenOn()();
    await settle();
    expect(locks).toHaveLength(1);
    expect(held()).toBe(0);
  });

  it('lets go after the idle limit, counted from the last use, and the next use takes it again', async () => {
    stop = keepScreenOn();
    await wait(IDLE_MINUTES - 1);
    window.dispatchEvent(new Event('keydown'));
    await wait(IDLE_MINUTES - 1);
    expect(held()).toBe(1);
    await wait(1);
    expect(held()).toBe(0);
    touch();
    await settle();
    expect(held()).toBe(1);
  });

  it('asks again on coming back, after the browser ended the lock', async () => {
    stop = keepScreenOn();
    await settle();
    locks[0].released = true; // the page was hidden
    document.dispatchEvent(new Event('visibilitychange')); // jsdom's page is always visible
    await settle();
    expect(held()).toBe(1);
  });

  it('carries on when the browser refuses, and asks again at the next touch', async () => {
    request.mockRejectedValueOnce(new DOMException('Low power', 'NotAllowedError'));
    stop = keepScreenOn();
    await settle();
    expect(held()).toBe(0);
    touch();
    await settle();
    expect(held()).toBe(1);
  });

  it('does nothing in a browser without wake locks', () => {
    Reflect.deleteProperty(navigator, 'wakeLock');
    expect(() => keepScreenOn()()).not.toThrow();
  });
});
