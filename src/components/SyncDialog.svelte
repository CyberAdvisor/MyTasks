<!--
  Forms behind Settings › Sync (FR-19.6, FR-19.7):
  - `token`: Change Token
  - `change-passphrase`: Change Passphrase (new, confirm; not the current
    one, which this device's key stands for, so a forgotten one can be replaced)
  - `enter-passphrase`: enter a passphrase changed on another device
  Each runs its action and closes on success, or shows the error and stays.
-->
<script lang="ts" module>
  export type SyncForm = 'token' | 'change-passphrase' | 'enter-passphrase';
</script>

<script lang="ts">
  import { MIN_PASSPHRASE } from '../lib/sync/crypto';
  import { PASSPHRASE_TIP, changedText, errorText } from '../lib/sync/messages';
  import { sync } from '../lib/sync/sync.svelte';

  let { form, onclose }: { form: SyncForm; onclose: () => void } = $props();

  const TITLES: Record<SyncForm, string> = {
    token: 'Change Token',
    'change-passphrase': 'Change Passphrase',
    'enter-passphrase': 'Enter New Passphrase',
  };

  let dialog: HTMLDialogElement;
  let first = $state('');
  let second = $state('');
  let busy = $state(false);
  let error = $state('');

  $effect(() => {
    dialog.showModal();
  });

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    error = '';
    if (form === 'change-passphrase') {
      if (first.length < MIN_PASSPHRASE) return void (error = `Use at least ${MIN_PASSPHRASE} characters.`);
      if (first !== second) return void (error = 'The new passphrases don’t match.');
    }
    busy = true;
    try {
      if (form === 'token') await sync.changeToken(first.trim());
      else if (form === 'change-passphrase') await sync.changePassphrase(first);
      else await sync.enterPassphrase(first);
      onclose();
    } catch (err) {
      error = errorText(err);
    } finally {
      busy = false;
    }
  }
</script>

<dialog
  class="form-dialog"
  bind:this={dialog}
  aria-labelledby="sync-form-title"
  oncancel={(e) => {
    e.preventDefault();
    if (!busy) onclose();
  }}
>
  <form onsubmit={submit}>
    <h2 id="sync-form-title">{TITLES[form]}</h2>
    {#if form === 'token'}
      <p>Paste a new personal access token (classic, gist scope) from the same GitHub account. It’s used for every gist connected on this device that used the old one.</p>
      <label class="form-label" for="sync-token">Personal access token</label>
      <input id="sync-token" class="form-field" type="password" bind:value={first} autocomplete="off" spellcheck="false" />
    {:else if form === 'change-passphrase'}
      <p>Your gist will be encrypted again with the new passphrase. You don’t need the current one: this device already holds its key. Your other devices will ask for the new one the next time they sync. If you use the Mac helper, run its setup again with the new passphrase.</p>
      <label class="form-label" for="sync-new">New passphrase</label>
      <input id="sync-new" class="form-field" type="password" bind:value={first} autocomplete="new-password" />
      <p class="tip">{PASSPHRASE_TIP}</p>
      <label class="form-label" for="sync-confirm">Confirm new passphrase</label>
      <input id="sync-confirm" class="form-field" type="password" bind:value={second} autocomplete="new-password" />
    {:else}
      <p>{changedText(sync.passphraseChange)} Enter the new one to keep syncing.</p>
      <label class="form-label" for="sync-enter">Passphrase</label>
      <input id="sync-enter" class="form-field" type="password" bind:value={first} autocomplete="current-password" />
    {/if}
    {#if error}<p class="form-error" role="alert">⚠ {error}</p>{/if}
    <div class="actions">
      <button type="button" class="btn-plain" disabled={busy} onclick={onclose}>Cancel</button>
      <button type="submit" class="btn-primary" disabled={busy || !first}>{busy ? 'Working…' : TITLES[form]}</button>
    </div>
  </form>
</dialog>

