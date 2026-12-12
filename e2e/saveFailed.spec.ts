/**
 * Failed saves (review C1): a save the database refuses is reported, once,
 * with OK and Reload, and nothing is half-saved.
 */
import { expect, test, type Page } from '@playwright/test';
import { addTask, connect, watchErrors } from './app';
import { fakeGitHub } from './fakeGitHub';

/** Make writes of tasks throw `name` (or stop when null), as a full disk or a broken database would. */
async function failWrites(page: Page, name: string | null): Promise<void> {
  await page.evaluate((n) => ((window as unknown as { __failWrites: string | null }).__failWrites = n), name);
}

/** The titles of the tasks stored on the device, read from its database. */
function storedTitles(): Promise<string[]> {
  return new Promise((resolve) => {
    const open = indexedDB.open('mytasks');
    open.onsuccess = () => {
      const all = open.result.transaction('todos').objectStore('todos').getAll();
      all.onsuccess = () => {
        resolve((all.result as { title: string; deletedAt: string | null }[]).filter((t) => !t.deletedAt).map((t) => t.title));
        open.result.close();
      };
    };
  });
}

/** Try to add a task with New Task, which stores it before its card opens. */
async function tryAdd(page: Page): Promise<void> {
  await page.getByRole('toolbar', { name: 'Actions' }).getByRole('button', { name: 'New Task' }).click();
}

test('a failed save says so, once, and changes nothing', async ({ context }) => {
  await fakeGitHub(context);
  await context.addInitScript(() => {
    for (const method of ['put', 'add'] as const) {
      const original = IDBObjectStore.prototype[method];
      IDBObjectStore.prototype[method] = function (this: IDBObjectStore, ...args: unknown[]) {
        const name = (window as unknown as { __failWrites?: string | null }).__failWrites;
        if (name && this.name === 'todos') throw new DOMException('Write refused by the test', name);
        return (original as (...a: unknown[]) => IDBRequest).apply(this, args);
      } as typeof original;
    }
  });
  const page = await context.newPage();
  const errors = watchErrors(page);
  await connect(page);
  await addTask(page, 'Saved before');
  // The card closes before its save ends: wait for the task to be stored before writes start failing.
  await expect.poll(() => page.evaluate(storedTitles)).toEqual(['Saved before']);

  // Storage full: its own message, and no card opens for a task that wasn't stored.
  await failWrites(page, 'QuotaExceededError');
  await tryAdd(page);
  const full = page.getByRole('dialog', { name: 'Storage is full' });
  await expect(full).toBeVisible();
  await expect(full).toContainText('Free up space on this device');
  await full.getByRole('button', { name: 'OK' }).click();
  await expect(full).toBeHidden();
  await expect(page.getByRole('group', { name: 'Edit task' })).toHaveCount(0);

  // Another failure: "Couldn't save"; a second failure while it shows doesn't stack a second message.
  await failWrites(page, 'UnknownError');
  await tryAdd(page);
  const failed = page.getByRole('dialog', { name: "Couldn't save" });
  await expect(failed).toBeVisible();
  await page.evaluate(() => {
    // Two more failures arrive while the message shows (a storage-full one among them).
    for (let i = 0; i < 2; i++) {
      const reason = new DOMException('Write refused by the test', 'QuotaExceededError');
      const promise = Promise.reject(reason);
      promise.catch(() => {});
      window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise, reason, cancelable: true }));
    }
  });
  await expect(page.getByRole('dialog', { name: /Couldn't save|Storage is full/ })).toHaveCount(1);
  await expect(failed).toBeVisible();

  // Reload: only what was saved before is there.
  await failWrites(page, null);
  await page.getByRole('dialog', { name: "Couldn't save" }).getByRole('button', { name: 'Reload' }).click();
  await expect(page.getByText('Saved before')).toBeVisible();
  await expect.poll(() => page.evaluate(storedTitles)).toEqual(['Saved before']);

  // The failures are logged, nothing else.
  expect(errors.filter((e) => !e.startsWith('console: Save failed'))).toEqual([]);
});

test('a browser that refuses storage shows what to do, not a blank page (1.28.0)', async ({ context, page }) => {
  // As Safari does with website data blocked: opening a database throws.
  await context.addInitScript(() => {
    IDBFactory.prototype.open = function () {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
  });
  await page.goto('/app/');
  await expect(page.getByRole('heading', { name: 'My Tasks can’t store data in this browser' })).toBeVisible();
  await expect(page.getByText('If this is a private or incognito window, open My Tasks in a normal window.')).toBeVisible();
  await expect(page.getByText(/allow them for localhost:\d+\./)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the Guide' })).toHaveAttribute('href', 'https://mytasks.fyi/guide/troubleshooting/#storage');
  await expect(page.getByRole('link', { name: 'Report it' })).toHaveAttribute('href', /^https:\/\/github\.com\/CyberAdvisor\/MyTasks\/issues\/new\?title=Something\+went\+wrong/);
  await expect(page.getByText('SecurityError')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
});
