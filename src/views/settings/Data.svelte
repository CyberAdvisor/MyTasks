<!--
  Settings › Your data (FR-25.1): Backup (FR-12.8: Save Backup downloads a
  file of all synced data; Restore from Backup… checks a file, confirms, then
  replaces everything), Archive (FR-12.11, ArchiveControls), the daily notes'
  file, its problems and Archive Notes… (FR-24.6, NotesArchiveControls; shown
  once the gist has a notes file; `#/settings/notes`, the sidebar's Make room
  when only the notes are near 5 MB, opens here), and Import From Other Apps
  (FR-12.6, ImportButton).
-->
<script lang="ts">
  import { tick } from 'svelte';
  import Icon from '../../components/Icon.svelte';
  import ChoiceDialog from '../../components/ChoiceDialog.svelte';
  import ImportButton from '../../components/ImportButton.svelte';
  import ArchiveControls from '../../components/ArchiveControls.svelte';
  import NotesArchiveControls from '../../components/NotesArchiveControls.svelte';
  import SiteLink from '../../components/SiteLink.svelte';
  import { notesChars, notesProblem } from '../../lib/notes/sync';
  import { sync } from '../../lib/sync/sync.svelte';
  import { errorText, whenSynced } from '../../lib/sync/messages';
  import { BackupError, backupProblemText, countsOf, countsText, readBackup, type Backup } from '../../lib/backup';
  import { saveBackup } from '../../lib/backupFile';
  import { fileSizeText } from '../../lib/model/overview';
  import { nearFileLimit } from '../../lib/model/limits';
  import { route } from '../../lib/state/route';

  let fileInput: HTMLInputElement;
  /**
   * A checked backup waiting for the restore confirmation. Raw: a deep
   * reactive copy would hand proxies to IndexedDB, which can't store them.
   */
  let pendingRestore = $state.raw<Backup | null>(null);
  /** The confirmation's note after Save Backup First; once a file is saved, its button goes. */
  let savedFirst = $state('');
  let savedFirstOk = $state(false);
  let backupBusy = $state(false);
  let backupMessage = $state('');
  let backupError = $state('');
  /** Archive Notes…' result and problem lines (FR-24.6). */
  let notesArchiveMessage = $state('');
  let notesArchiveError = $state('');
  /** `#/settings/notes` opens at the daily notes (the sidebar's Make room). */
  $effect(() => {
    if ($route.kind === 'settings' && $route.section === 'notes') {
      void tick().then(() => document.getElementById('notes-heading')?.scrollIntoView({ block: 'start' }));
    }
  });
  /** Archive's result and problem lines (FR-12.11). */
  let archiveMessage = $state('');
  let archiveError = $state('');
  /** Import From Other Apps' result and problem lines (FR-12.6). */
  let importMessage = $state('');
  let importError = $state('');

  async function onSaveBackup() {
    backupMessage = backupError = '';
    try {
      backupMessage = await saveBackup();
    } catch (e) {
      console.error(e);
      backupError = 'The backup file couldn’t be saved. Try again.';
    }
  }

  /** A file was picked: check it completely, then ask before restoring. */
  async function onBackupPicked() {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    backupMessage = backupError = '';
    try {
      pendingRestore = readBackup(await file.text());
      [savedFirst, savedFirstOk] = ['', false];
    } catch (e) {
      backupError = e instanceof BackupError ? backupProblemText(e.code) : 'This file couldn’t be read. Nothing was changed.';
    }
  }

  async function onRestoreChoice(v: string | null) {
    const backup = pendingRestore;
    if (v === 'save') {
      try {
        const done = await saveBackup();
        if (done) [savedFirst, savedFirstOk] = [done, true];
      } catch (e) {
        console.error(e);
        savedFirst = 'The backup file couldn’t be saved. Try again.';
      }
      return;
    }
    pendingRestore = null;
    if (v !== 'restore' || !backup) return;
    backupBusy = true;
    try {
      const result = await sync.restore(backup.list, backup.notes);
      const from = `Restored from the backup saved ${whenSynced(backup.savedAt)}.`;
      if (result === 'synced') backupMessage = from;
      else if (result === 'pending') backupMessage = `${from} Your gist will be updated at the next sync.`;
    } catch (e) {
      backupError = `Restore needs a working sync connection, so nothing was changed. ${errorText(e)}`;
    } finally {
      backupBusy = false;
    }
  }
</script>

<section aria-labelledby="backup-heading">
  <h2 id="backup-heading">Backup</h2>
  <div class="sync-buttons">
    <button type="button" class="outline" onclick={onSaveBackup}>Save Backup</button>
    <button type="button" class="outline" disabled={backupBusy} onclick={() => fileInput.click()}>
      {backupBusy ? 'Restoring…' : 'Restore from Backup…'}
    </button>
    <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={onBackupPicked} />
  </div>
  {#if backupMessage}<p class="backup-done" role="status">{backupMessage}</p>{/if}
  {#if backupError}<p class="form-error" role="alert">⚠ {backupError}</p>{/if}
  <p class="help">
    The backup file is a copy of your tasks, synced settings and daily notes that you keep yourself. It is not
    encrypted: anyone who can open it can read your tasks and notes. Restoring replaces all your tasks and notes, on
    every device, with the file’s.
  </p>
</section>

<section aria-labelledby="archive-heading">
  <h2 id="archive-heading">Archive</h2>
  <ArchiveControls onmessage={(t) => (archiveMessage = t)} onerror={(t) => (archiveError = t)} />
  {#if archiveMessage}<p class="backup-done" role="status">{archiveMessage}</p>{/if}
  {#if archiveError}<p class="form-error" role="alert">⚠ {archiveError}</p>{/if}
  <p class="help">
    Saves completed tasks and projects to a new CSV file, then removes them from My Tasks on every device, so your gist
    stays small. Removing them can’t be undone, so keep the file; Import… can bring them back from it.
  </p>
</section>

{#if $notesProblem || $notesChars !== null}
<section aria-labelledby="notes-heading">
  <h2 id="notes-heading">Daily Notes</h2>
  {#if $notesProblem === 'unreadable'}
    <p class="sync-problem" role="alert">
      <Icon name="alert" size={15} color="var(--danger)" /> The gist's daily notes can't be read. They're left as they
      are, and this device's notes aren't written over them.
    </p>
  {:else if $notesProblem === 'toolarge'}
    <p class="sync-problem" role="alert">
      <Icon name="alert" size={15} color="var(--danger)" /> The daily notes are over 5 MB, so changes to them aren't
      synced. Shorten or clear some notes.
    </p>
  {/if}
  {#if $notesChars !== null}
    {#if nearFileLimit($notesChars)}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--danger)" /> Notes file: {fileSizeText($notesChars)}. Archive old notes to
        make room.
      </p>
    {:else}
      <p class="help">Notes file: {fileSizeText($notesChars)}.</p>
    {/if}
    <NotesArchiveControls onmessage={(t) => (notesArchiveMessage = t)} onerror={(t) => (notesArchiveError = t)} />
    {#if notesArchiveMessage}<p class="backup-done" role="status">{notesArchiveMessage}</p>{/if}
    {#if notesArchiveError}<p class="form-error" role="alert">⚠ {notesArchiveError}</p>{/if}
    <p class="help">
      Archive Notes… saves the notes for older days to a Markdown file, which is not encrypted, then removes them from
      every device. A note written ahead is archived only once its day is past.
    </p>
  {/if}
</section>
{/if}

<section aria-labelledby="import-heading">
  <h2 id="import-heading">Import From Other Apps</h2>
  <div class="sync-buttons">
    <ImportButton disabled={backupBusy} onmessage={(t) => (importMessage = t)} onerror={(t) => (importError = t)} />
  </div>
  {#if importMessage}<p class="backup-done" role="status">{importMessage}</p>{/if}
  {#if importError}<p class="form-error" role="alert">⚠ {importError}</p>{/if}
  <p class="help">
    Add tasks from a CSV file in My Tasks’ format, from one or more Todoist exports, or from OmniFocus’s plain-text export. What’s in the file is added to
    your tasks; nothing is replaced. The file’s columns, a template and a sample are on
    <SiteLink page="import">Import from other apps</SiteLink>.
  </p>
</section>

{#if pendingRestore}
  <ChoiceDialog
    title="Replace all your tasks with this backup?"
    message={`This backup was saved ${whenSynced(pendingRestore.savedAt)} and holds ${countsText(countsOf(pendingRestore.list, pendingRestore.notes))}.`}
    points={[
      'Everything created since the backup is deleted, and everything changed since goes back to the backup’s version.',
      pendingRestore.notes
        ? 'Your daily notes are replaced with the backup’s too.'
        : 'This backup is from before daily notes were backed up, so your daily notes stay as they are.',
      'Your other devices match the backup when they next sync. Changes they haven’t synced yet are overwritten, but a task created there and not yet synced is kept.',
      'A backup from another gist replaces your tasks rather than adding to them.',
      'This device’s appearance, token, passphrase and gist connection don’t change.',
      'Restore can’t be undone.',
    ]}
    note={savedFirst}
    choices={[
      ...(savedFirstOk ? [] : [{ label: 'Save Backup First', value: 'save' }]),
      { label: 'Restore', value: 'restore', danger: true },
    ]}
    onchoose={onRestoreChoice}
  />
{/if}
