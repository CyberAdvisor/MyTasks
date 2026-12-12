/**
 * The page shown instead of the app when this device's storage can't be
 * read at start-up (1.28.0): the browser refused it (website data blocked,
 * some private windows), the device is out of space, or the stored data is
 * damaged. Before, the app stayed on a blank page.
 */
import { failureKind } from './db/failures';

export interface StorageProblem {
  title: string;
  intro: string;
  steps: string[];
}

/** What to say for the error the start-up read failed with. */
export function storageProblem(e: unknown, host: string = location.host): StorageProblem {
  if (failureKind(e) === 'storageFull') {
    return {
      title: 'This device is out of space',
      intro: 'My Tasks keeps your tasks on this device, and it has no room left, so My Tasks can’t open. Tasks already in your gist are unaffected.',
      steps: ['Free up space on this device: delete apps, photos or files you don’t need.', 'Reload My Tasks.'],
    };
  }
  return {
    title: 'My Tasks can’t store data in this browser',
    intro:
      'My Tasks keeps your tasks on this device, in the browser’s storage, and the browser refused it, so My Tasks can’t open. Tasks already in your gist are unaffected.',
    steps: [
      'If this is a private or incognito window, open My Tasks in a normal window.',
      `If the browser is set to block cookies and website data, allow them for ${host}. The Guide shows where, for each browser.`,
      'Reload My Tasks.',
      'If it still fails, the browser’s data for My Tasks may be damaged. Use Report it, so it can be fixed.',
    ],
  };
}
