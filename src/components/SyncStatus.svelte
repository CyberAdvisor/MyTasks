<!--
  The sidebar's sync status (FR-19.8). The bottom line always shows the
  last sync (or Syncing…) on one line, with any content passed in, the
  build's version, on its right. A message goes on its own line above it
  when there is one: Offline (with how many changes wait to sync), or the
  problem, which links to Settings ›
  Sync, where it is explained and fixed. From 4,500 tasks or a 4.5 MB gist
  file (as the last sync left it), whichever comes first, a line above says
  how near the gist's limits it is (NFR-7), with a link to the Guide's
  section on making room.
  Above them all, the latest problem on this device (FR-25.2), such as "The
  daily check failed", in red; clicking it opens its details. Below the
  sync message, the daily notes not syncing (1.28.0), with Fix opening
  Settings › Your data at the notes. Below that, the first thing the Mac helper's status says (1.28.0), such
  as "Mac helper: no calendar access", with Fix opening Settings › Calendar
  and reminders, where they're all explained.
  Clicking the bottom line (its icon and text) syncs now, as Settings › Sync
  Now does (Michael, 2026-11-18); not while a sync is running.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import { hrefFor } from '../lib/state/route';
  import { notesLine, syncMessage, syncedLine } from '../lib/sync/messages';
  import { sync } from '../lib/sync/sync.svelte';
  import { changesSince, taskCount } from '../lib/state/live';
  import { roomFix, roomWarning } from '../lib/model/limits';
  import { notesChars, notesProblem } from '../lib/notes/sync';
  import { siteUrl } from '../lib/website';
  import { problems } from '../lib/state/problems.svelte';
  import { problemTitle } from '../lib/model/problems';
  import { helperNoticeList } from '../lib/calendar/helperStatus';

  /** Shown at the right of the bottom line. */
  let { children }: { children?: Snippet } = $props();

  /** While offline: how many changes wait to sync, counted from when the last sync read this device (FR-19.13). */
  let waiting = $state(0);
  $effect(() => {
    const since = sync.config?.lastSync?.readAt ?? sync.config?.lastSyncedAt;
    if (sync.status !== 'offline' || !since) return void (waiting = 0);
    return changesSince(since).subscribe((n) => (waiting = n));
  });

  /** How near the gist's limits it is, by tasks, by size or by its daily notes' size; null when none is near. */
  let room = $derived(roomWarning($taskCount, sync.config?.lastSync?.chars, $notesChars));
  /** Only the notes near 5 MB: Make room opens Settings › Daily Notes (FR-24.6). */
  let notesFix = $derived(roomFix($taskCount, sync.config?.lastSync?.chars, $notesChars) === 'notes');
  let line = $derived(syncedLine(sync.status, sync.config?.lastSyncedAt ?? null));
  /** The daily notes not syncing though the tasks do (1.28.0): Fix opens Settings › Your data at the notes. */
  let notes = $derived(notesLine($notesProblem));
  let message = $derived(syncMessage(sync.status, sync.problem, sync.config?.lastSyncedAt ?? null, waiting));

  /** Sync now; how it went shows in this line, as for any sync. */
  function syncNow() {
    void sync.syncNow().catch((e) => console.error('Sync failed', e));
  }
</script>

<div class="sync" role="status">
  {#if problems.shown}
    <button type="button" class="message problem" onclick={() => (problems.open = true)}>
      <Icon name="alert" size={13} color="var(--danger)" />
      <span>{problemTitle(problems.shown.where)} <span class="fix">Details</span></span>
    </button>
  {/if}
  {#if room}
    <a
      href={notesFix ? hrefFor({ kind: 'settings', section: 'notes' }) : siteUrl('guideTaskLimit')}
      target={notesFix ? undefined : '_blank'}
      rel={notesFix ? undefined : 'noopener'}
      class="message limit"
    >
      <Icon name="alert" size={13} color="var(--danger)" />
      <span>{room} <span class="fix">Make room</span></span>
    </a>
  {/if}
  {#if message && sync.status === 'error'}
    <a href={hrefFor({ kind: 'settings', category: 'sync' })} class="message">
      <Icon name="alert" size={13} color="var(--danger)" />
      <span>{message} <span class="fix">{sync.problem === 'passphrase' ? 'Enter it' : 'Fix'}</span></span>
    </a>
  {:else if message}
    <div class="message">
      <Icon name="cloud-off" size={13} />
      <span>{message}</span>
    </div>
  {/if}
  {#if notes && sync.status !== 'error'}
    <a href={hrefFor({ kind: 'settings', section: 'notes' })} class="message">
      <Icon name="alert" size={13} color="var(--danger)" />
      <span>{notes} <span class="fix">Fix</span></span>
    </a>
  {/if}
  {#if $helperNoticeList.length}
    <a href={hrefFor({ kind: 'settings', category: 'calendar' })} class="message">
      <Icon name="alert" size={13} color="var(--p2)" />
      <span>{$helperNoticeList[0].line} <span class="fix">Fix</span></span>
    </a>
  {/if}
  <div class="line">
    <button
      type="button"
      class="now"
      title="Sync now"
      aria-label="{line}. Sync now"
      disabled={!sync.config || sync.status === 'syncing'}
      onclick={syncNow}
    >
      <Icon name={sync.status === 'syncing' ? 'sync' : 'cloud'} size={13} />
      <span class="text">{line}</span>
    </button>
    {@render children?.()}
  </div>
</div>

<style>
  .sync {
    font-size: 12px;
    color: var(--text-3);
  }
  .message {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 6px 18px 0;
    line-height: 1.4;
    color: inherit;
    text-decoration: none;
  }
  /* The problem line is a button that reads as the other lines. */
  .problem {
    width: 100%;
    border: 0;
    background: transparent;
    font: inherit;
    text-align: left;
    cursor: pointer;
    color: var(--danger);
  }
  /* Line the icon up with the first line of text. */
  .message > :global(svg) {
    flex: none;
    margin-top: 2px;
  }
  .fix {
    color: var(--accent-text);
    white-space: nowrap;
  }
  .line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 18px;
    padding: 6px 18px;
  }
  /* The status itself is the Sync Now button: no button look, just the text. */
  .now {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border: 0;
    background: transparent;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .now:disabled {
    cursor: default;
    opacity: 1;
  }
  .now:not(:disabled):hover .text {
    color: var(--text-2);
  }
  .text {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
