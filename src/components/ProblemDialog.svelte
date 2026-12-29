<!--
  A problem's details (FR-25.2), opened from the sidebar's red line: what
  failed, when, the version and the error. Copy details puts them on the
  clipboard; Report it opens Settings › Questions, Problems, Suggestions? with
  them (and the browser) filled in; Dismiss hides the line, the log
  keeping the problem. Escape closes the dialog and keeps the line.
-->
<script lang="ts">
  import { problems } from '../lib/state/problems.svelte';
  import { SOURCE_NAMES, problemText, problemTime, problemTitle, type Problem } from '../lib/model/problems';

  import { fillProblem } from '../lib/state/contact.svelte';
  import { go } from '../lib/state/route';

  let { problem }: { problem: Problem } = $props();

  let dialog: HTMLDialogElement;
  /** Copy details' result, shown above the buttons. */
  let note = $state('');

  $effect(() => {
    dialog.showModal();
  });

  /** Report it: the contact page, filled in; the line stays until dismissed. */
  function report(): void {
    fillProblem(problem, navigator.userAgent);
    problems.open = false;
    go({ kind: 'settings', category: 'contact' });
  }

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(problemText(problem));
      note = 'Copied.';
    } catch {
      note = "Couldn't copy. Select the details and copy them instead.";
    }
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="problem-title"
  oncancel={(e) => {
    e.preventDefault();
    problems.open = false;
  }}
>
  <h2 id="problem-title">{problemTitle(problem.where)}</h2>
  <dl>
    <dt>What failed</dt>
    <dd>{SOURCE_NAMES[problem.where]}</dd>
    <dt>When</dt>
    <dd>{problemTime(problem.at)}</dd>
    <dt>Version</dt>
    <dd>{problem.version}</dd>
    <dt>Error</dt>
    <dd><code>{problem.message}</code></dd>
  </dl>
  <p class="help">
    Report it fills in an email with these details and your browser's name, for you to read before you send it. Every problem on this
    device is listed in Settings › About My Tasks.
  </p>
  {#if note}<p class="note" role="status">{note}</p>{/if}
  <div class="actions">
    <button type="button" class="btn-plain" onclick={() => void copy()}>Copy details</button>
    <button type="button" class="btn-plain" onclick={report}>Report it</button>
    <button type="button" class="choice" onclick={() => problems.dismiss()}>Dismiss</button>
  </div>
</dialog>

<style>
  dialog {
    border: 0;
    border-radius: 12px;
    padding: 20px 22px 16px;
    max-width: 460px;
    width: calc(100% - 32px);
    box-shadow: var(--shadow-dialog);
  }
  dialog::backdrop {
    background: var(--overlay);
  }
  h2 {
    margin: 0 0 12px;
    font-size: 17px;
  }
  dl {
    margin: 0 0 12px;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 12px;
    font-size: 14px;
    line-height: 1.45;
  }
  dt {
    color: var(--text-2);
  }
  dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
    user-select: text;
  }
  code {
    font-size: 13px;
  }
  .help,
  .note {
    margin: 0 0 14px;
    font-size: 13px;
    color: var(--text-2);
    line-height: 1.4;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
  }
  .choice {
    border: 0;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
    padding: 8px 14px;
    font-weight: 600;
  }
</style>
