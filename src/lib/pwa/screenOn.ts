/**
 * The screen stays on while a task is open, so it doesn't dim in the
 * middle of a checklist. App.svelte calls this when a card opens and stops it
 * when the card closes.
 *
 * It uses the browser's screen wake lock, which the browser itself ends when
 * the page is hidden, so it's asked for again on the way back. A task left
 * open by mistake mustn't drain the battery: after `IDLE_MINUTES` without a
 * touch, click or key press the lock is let go, and the next one takes it
 * again.
 *
 * A browser without wake locks, or one that refuses (saving power, say),
 * leaves the screen dimming as the device is set to. That isn't a fault, so
 * nothing is reported; the Guide's Troubleshooting says why it can happen.
 * The next touch, click or key press asks again.
 */

/** With no touch, click or key press for this long, the screen may dim again. */
export const IDLE_MINUTES = 15;

/** What counts as using the app. */
const USES = ['pointerdown', 'keydown'] as const;

/** Keep the screen on. Returns a function that lets it dim again. */
export function keepScreenOn(): () => void {
  // Missing in older browsers, whatever the types say.
  const wakeLock = navigator.wakeLock as WakeLock | undefined;
  if (!wakeLock) return () => {};

  let lock: WakeLockSentinel | null = null;
  let wanted = true;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const letGo = () => {
    wanted = false;
    clearTimeout(timer);
    void lock?.release().catch(() => {});
    lock = null;
  };

  const ask = async () => {
    if (lock && !lock.released) return;
    try {
      const got = await wakeLock.request('screen');
      // The card closed while the browser was answering, or an earlier request got there first.
      if (!wanted || (lock && !lock.released)) await got.release();
      else lock = got;
    } catch {
      // Refused: the screen dims as usual.
    }
  };

  const used = () => {
    wanted = true;
    clearTimeout(timer);
    timer = setTimeout(letGo, IDLE_MINUTES * 60_000);
    void ask();
  };
  const onVisibility = () => {
    if (document.visibilityState === 'visible') used();
  };

  for (const type of USES) window.addEventListener(type, used, true);
  document.addEventListener('visibilitychange', onVisibility);
  used();

  return () => {
    for (const type of USES) window.removeEventListener(type, used, true);
    document.removeEventListener('visibilitychange', onVisibility);
    letGo();
  };
}
