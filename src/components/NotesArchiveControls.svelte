<!--
  Settings › Daily Notes' Archive Notes… (FR-24.6): the notes for days more
  than a number of days ago (365 by default) are saved to a new Markdown file,
  then cleared on every device, after a confirmation. The file is saved first;
  if the share sheet is dismissed, nothing is removed. A download can't say
  whether the file was kept, so the user is asked before anything is removed.
  Messages go to the section through onmessage and onerror, as
  ArchiveControls' do.
-->
<script lang="ts">
  import ChoiceDialog from './ChoiceDialog.svelte';
  import { today } from '../lib/model/dates';
  import { archiveCutoff, downloadCheck, longDate, notArchived } from '../lib/archive';
  import { notesArchiveFileName, notesCount, notesMarkdown, selectNotes } from '../lib/notes/archive';
  import type { DayNote } from '../lib/notes/model';
  import { archiveNotes, readNotes } from '../lib/notes/store';
  import { saveFile } from '../lib/saveFile';
  import { settings } from '../lib/state/live';

  let { onmessage, onerror }: { onmessage: (text: string) => void; onerror: (text: string) => void } = $props();

  /** Days, as typed; checked when Archive Notes… is pressed. */
  let days = $state('365');
  let busy = $state(false);
  /** The notes waiting for the confirmation, and the day they're before. Raw: never edited. */
  let pending = $state.raw<{ notes: DayNote[]; before: string } | null>(null);
  /** Notes whose file went out as a download, waiting for the user to say it's there. Raw: never edited. */
  let downloaded = $state.raw<{ notes: DayNote[]; name: string } | null>(null);

  async function onArchive() {
    onmessage('');
    onerror('');
    const n = Number(days);
    if (!/^\d+$/.test(days.trim()) || n < 1) {
      onerror('Enter a number of days, 1 or more.');
      return;
    }
    const before = archiveCutoff(today(), n);
    const notes = selectNotes(await readNotes(), before);
    if (!notes.length) onmessage(`No daily notes before ${longDate(before)}.`);
    else pending = { notes, before };
  }

  async function onChoose(v: string | null) {
    const p = pending;
    pending = null;
    if (v !== 'archive' || !p) return;
    busy = true;
    try {
      const name = notesArchiveFileName(today(), $settings.gistLabel);
      const saved = await saveFile(new File([notesMarkdown(p.notes)], name, { type: 'text/markdown' }));
      if (saved === 'dismissed') {
        onmessage('Nothing was archived: the file wasn’t saved.');
        return;
      }
      if (saved === 'downloaded') {
        // Removed only once the user says the file is there.
        downloaded = { notes: p.notes, name };
        return;
      }
      await remove(p.notes, name, saved);
    } catch {
      onerror('Archiving didn’t finish. Nothing was removed unless its file was saved; try again.');
    } finally {
      busy = false;
    }
  }

  async function onChecked(v: string | null) {
    const d = downloaded;
    downloaded = null;
    if (!d) return;
    if (v !== 'remove') {
      onmessage(notArchived('Archive Notes…'));
      return;
    }
    busy = true;
    try {
      await remove(d.notes, d.name, 'downloaded');
    } catch {
      onerror('Archiving didn’t finish. Nothing was removed unless its file was saved; try again.');
    } finally {
      busy = false;
    }
  }

  /** Remove the archived notes, now that their file is kept, and say so. */
  async function remove(notes: DayNote[], name: string, saved: 'shared' | 'downloaded') {
    const removed = await archiveNotes(notes);
    const kept = notes.length - removed;
    const keptText = kept ? ` ${notesCount(kept)} changed meanwhile ${kept === 1 ? 'was' : 'were'} kept.` : '';
    onmessage(
      saved === 'shared'
        ? `Archived ${notesCount(removed)} to ${name}. Choose Save to Files to keep it.${keptText}`
        : `Archived ${notesCount(removed)}. File downloaded: ${name}${keptText}`,
    );
  }
</script>

<div class="archive-row">
  <label for="notes-archive-days">Archive notes older than</label>
  <input id="notes-archive-days" type="text" inputmode="numeric" size="4" bind:value={days} />
  <span>days</span>
  <button type="button" class="outline" disabled={busy} onclick={onArchive}>{busy ? 'Archiving…' : 'Archive Notes…'}</button>
</div>

{#if pending}
  <ChoiceDialog
    title={`Archive ${notesCount(pending.notes.length)}?`}
    message={`They're for days before ${longDate(pending.before)}.`}
    points={[
      `They’re saved to a new file, ${notesArchiveFileName(today(), $settings.gistLabel)}, then removed from My Tasks on every device.`,
      'This can’t be undone in My Tasks, and the file can’t be read back in: keep it.',
    ]}
    choices={[{ label: 'Archive', value: 'archive', danger: true }]}
    onchoose={onChoose}
  />
{/if}

{#if downloaded}
  <ChoiceDialog {...downloadCheck(downloaded.name)} cancelLabel="Keep Them" choices={[{ label: 'Remove Them', value: 'remove', danger: true }]} onchoose={onChecked} />
{/if}

<style>
  .archive-row {
    display: flex;
    font-size: 14px;
    margin: 4px 0 2px;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .archive-row input {
    width: 4em;
    text-align: right;
  }
</style>
