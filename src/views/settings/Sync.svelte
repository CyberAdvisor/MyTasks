<!--
  Settings › Sync and gists (FR-19.6 to FR-19.8, FR-19.16): Your Gists (each
  gist on this device with Rename… or Switch, then Add Gist…), then the open
  gist's connection, its problems and their fixes, what's in it (FR-12.12),
  Sync Now, Change Token, Change Passphrase and Disconnect.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import ChoiceDialog from '../../components/ChoiceDialog.svelte';
  import SyncDialog, { type SyncForm } from '../../components/SyncDialog.svelte';
  import RenameGistDialog from '../../components/RenameGistDialog.svelte';
  import { settings } from '../../lib/state/live';
  import { gistName } from '../../lib/model/settings';
  import * as repo from '../../lib/db/repo';
  import { deviceGists } from '../../lib/gists/onDevice.svelte';
  import { activeDbName } from '../../lib/gists/active';
  import { ui } from '../../lib/state/ui.svelte';
  import { sync } from '../../lib/sync/sync.svelte';
  import { errorText, problemText, whenSynced } from '../../lib/sync/messages';
  import { fileSizeText } from '../../lib/model/overview';
  import { saveBackup } from '../../lib/backupFile';
  import { calendar, helperState, latestTime } from '../../lib/calendar/calendar';
  import { ticksWrittenAt } from '../../lib/reminders/ticks';

  /** The sync form open, if any. */
  let syncForm = $state<SyncForm | null>(null);
  let confirmDisconnect = $state(false);
  let syncBusy = $state(false);
  let syncError = $state('');

  /** Run a Sync button's action, showing an error under the buttons. */
  async function syncAction(action: () => Promise<void>) {
    syncError = '';
    syncBusy = true;
    try {
      await action();
    } catch (e) {
      syncError = errorText(e);
    } finally {
      syncBusy = false;
    }
  }

  /** The other gists Change Token couldn't check, by name (1.28.0). */
  let skippedNames = $derived(
    sync.tokenSkipped.map((d) => {
      const g = deviceGists.list.find((x) => x.db === d);
      return g ? gistName(g.label) : 'a gist removed since';
    }),
  );

  /** What Recreate Gist did (1.28.0). */
  let recreated = $state('');

  /** Rename… is open (FR-19.14). */
  let renaming = $state(false);
  /** Several gists on this device: Disconnect then removes only the open one (FR-19.16). */
  let severalGists = $derived(deviceGists.list.length > 1);
  /** When the helper last wrote this gist (calendar.json or ticks.json), once it has written its calendar file. */
  let helperUpdatedAt = $derived(helperState($calendar) === 'ready' ? latestTime($calendar.updatedAt, $ticksWrittenAt) : null);
  /** "In your gist": counted again after each sync. */
  let counts = $state<Awaited<ReturnType<typeof repo.gistCounts>> | null>(null);
  $effect(() => {
    void sync.config?.lastSyncedAt;
    repo.gistCounts().then((c) => (counts = c));
  });
  /** Replace With Gist (a device away too long) waiting for its confirmation. */
  let askReplace = $state(false);
  /** Replace Gist With This Device's confirmation is open (1.28.0). */
  let askOverwrite = $state(false);

  async function keepBackup(): Promise<void> {
    try {
      awayBackup = await saveBackup();
    } catch {
      awayBackup = 'The backup file couldn’t be saved. Try again.';
    }
  }
  /** The note under the away message after its Save Backup. */
  let awayBackup = $state('');

  /** Switch to another gist, then start again on it (FR-19.11). */
  function switchGist(db: string) {
    void syncAction(async () => {
      await sync.switchTo(db);
      location.replace(location.pathname);
    });
  }

  /** Disconnect clears this gist from the device, then the app restarts on another gist or at Setup. */
  async function onDisconnectChoice(v: string | null) {
    confirmDisconnect = false;
    if (v !== 'disconnect') return;
    await sync.disconnect();
    location.replace(location.pathname);
  }
</script>

<section aria-labelledby="sync-heading">
  <h2 id="sync-heading">Sync</h2>
  <h3 id="your-gists">Your Gists</h3>
  <ul class="gists" aria-labelledby="your-gists">
    {#each deviceGists.list as g (g.db)}
      {@const open = g.db === activeDbName()}
      <li>
        <span class="gist-dot" style={`background: var(--gist-${g.label.colour})`} aria-hidden="true"></span>
        <span class="gist-name">{gistName(g.label)}</span>
        {#if open}<span class="gist-open">Open</span>{/if}
        {#if open}
          <button type="button" class="outline" onclick={() => (renaming = true)}>Rename…</button>
        {:else}
          <button type="button" class="outline" disabled={syncBusy} onclick={() => switchGist(g.db)}>Switch</button>
        {/if}
      </li>
    {/each}
  </ul>
  <p class="sync-buttons"><button type="button" class="outline" onclick={() => (ui.addingGist = true)}>Add Gist…</button></p>
  {#if severalGists}<h3>{gistName(deviceGists.active?.label ?? $settings.gistLabel)}</h3>{/if}
  {#if sync.status === 'error' && sync.problem}
    <p class="sync-problem" role="alert"><Icon name="alert" size={15} color="var(--danger)" /> {problemText(sync.problem, sync.retryAt, sync.passphraseChange)}</p>
    {#if sync.problem === 'passphrase'}
      <p><button type="button" class="btn-primary" onclick={() => (syncForm = 'enter-passphrase')}>Enter New Passphrase</button></p>
    {:else if sync.problem === 'malformed' || sync.problem === 'invalid'}
      <p class="sync-buttons">
        <button type="button" class="outline" onclick={() => void keepBackup()}>Save Backup</button>
        {#if sync.problem === 'malformed'}
          <button type="button" class="btn-primary" disabled={syncBusy} onclick={() => (askOverwrite = true)}>Replace Gist With This Device</button>
        {:else}
          <button type="button" class="btn-primary" disabled={syncBusy} onclick={() => (askReplace = true)}>Replace With Gist</button>
        {/if}
      </p>
      {#if awayBackup}<p class="help">{awayBackup}</p>{/if}
    {:else if sync.problem === 'away'}
      <p class="sync-buttons">
        <button type="button" class="outline" onclick={() => void keepBackup()}>Save Backup</button>
        <button type="button" class="btn-primary" disabled={syncBusy} onclick={() => (askReplace = true)}>Replace With Gist</button>
      </p>
      {#if awayBackup}<p class="help">{awayBackup}</p>{/if}
    {:else if sync.problem === 'notfound'}
      <p><button type="button" class="btn-primary" disabled={syncBusy} onclick={() => syncAction(async () => {
        recreated = (await sync.recreateGist()) === 'joined'
          ? 'Another device had already made your gist again, so this device joined it and merged its tasks.'
          : 'Your gist was made again from the tasks on this device. On your other devices, use Recreate Gist too: they join this one.';
      })}>Recreate Gist</button></p>
    {/if}
  {:else if sync.status === 'offline'}
    <p class="sync-state"><Icon name="cloud-off" size={16} /> Offline — changes are saved on this device and sync when you’re back online.</p>
  {:else}
    <p class="sync-state"><Icon name="check" size={16} color="var(--c-logbook)" /> Connected to GitHub Gist</p>
  {/if}
  {#if recreated}<p class="help" role="status">{recreated}</p>{/if}
  {#if skippedNames.length}
    <p class="sync-problem" role="alert">
      <Icon name="alert" size={15} color="var(--danger)" /> Change Token couldn’t check {skippedNames.length === 1 ? 'this gist' : 'these gists'},
      so {skippedNames.length === 1 ? 'it keeps' : 'they keep'} the old token: {skippedNames.join(', ')}. Switch to each one and use
      Change Token there too.
    </p>
  {/if}
  {#if sync.config}
    <p class="help">
      Gist {sync.config.gistId.slice(0, 8)}…{#if sync.config.lastSyncedAt}&nbsp;· Last synced {whenSynced(sync.config.lastSyncedAt)}{/if}{#if helperUpdatedAt}&nbsp;· Calendar helper last updated {whenSynced(helperUpdatedAt)}{/if}
    </p>
  {/if}
  {#if sync.config && counts}
    <table class="overview" aria-label="In your gist">
      <caption>In your gist</caption>
      <thead><tr><th></th><th>Open</th><th>Completed</th><th>In Trash</th><th>Deleted</th></tr></thead>
      <tbody>
        {#each [['Tasks', counts.tasks], ['Projects', counts.projects]] as const as [label, c] (label)}
          <tr><th scope="row">{label}</th><td>{c.open}</td><td>{c.completed}</td><td>{c.trash}</td><td>{c.deleted}</td></tr>
        {/each}
      </tbody>
    </table>
    <p class="help">
      File size: {sync.config.lastSync?.chars ? fileSizeText(sync.config.lastSync.chars) : 'after the next sync'}{#if sync.config.lastSyncedAt}&nbsp;· as of the last sync, {whenSynced(sync.config.lastSyncedAt)}{/if}.
      Completed includes canceled items; Deleted counts the small markers kept so other devices delete their copies too,
      cleared after 180 days.
    </p>
  {/if}
  <div class="sync-buttons">
    <button type="button" class="outline" disabled={sync.status === 'syncing'} onclick={() => syncAction(() => sync.syncNow())}>
      {sync.status === 'syncing' ? 'Syncing…' : 'Sync Now'}
    </button>
    <button type="button" class="outline" onclick={() => (syncForm = 'token')}>Change Token</button>
    <button type="button" class="outline" onclick={() => (syncForm = 'change-passphrase')}>Change Passphrase</button>
    <button type="button" class="outline danger" onclick={() => (confirmDisconnect = true)}>
      {severalGists ? 'Disconnect This Gist' : 'Disconnect This Device'}
    </button>
  </div>
  {#if syncError}<p class="form-error" role="alert">⚠ {syncError}</p>{/if}
  <p class="help">
    Your tasks are encrypted with your passphrase before they reach GitHub. Disconnecting removes your tasks, token
    and key from this device; your tasks stay in your gist.
  </p>
</section>

{#if syncForm}
  <SyncDialog form={syncForm} onclose={() => (syncForm = null)} />
{/if}

{#if renaming}
  <RenameGistDialog label={$settings.gistLabel} onclose={() => (renaming = false)} />
{/if}

{#if askReplace}
  <ChoiceDialog
    title="Replace this device’s tasks?"
    message="This device’s tasks and settings will become exactly the ones in your gist. Anything changed here and not yet synced will be lost."
    choices={[{ label: 'Replace', value: 'replace', danger: true }]}
    onchoose={(v) => {
      askReplace = false;
      if (v === 'replace') void syncAction(async () => {
        await sync.replaceWithGist();
        await sync.syncNow();
      });
    }}
  />
{/if}

{#if askOverwrite}
  <ChoiceDialog
    title="Replace the tasks in your gist?"
    message="The tasks file in your gist becomes this device’s tasks and settings. Your daily notes there are kept. Your other devices then sync with it, keeping changes they haven’t synced yet."
    choices={[{ label: 'Replace Gist', value: 'replace', danger: true }]}
    onchoose={(v) => {
      askOverwrite = false;
      if (v === 'replace') void syncAction(() => sync.replaceGistWithDevice());
    }}
  />
{/if}

{#if confirmDisconnect && severalGists}
  <ChoiceDialog
    title={`Disconnect “${gistName($settings.gistLabel)}”?`}
    message="This gist’s tasks, token and key are removed from this device, and your other gists stay. Its tasks stay in the gist, and Add Gist… can bring it back."
    choices={[{ label: 'Disconnect', value: 'disconnect', danger: true }]}
    onchoose={onDisconnectChoice}
  />
{:else if confirmDisconnect}
  <ChoiceDialog
    title="Disconnect this device?"
    message="Your tasks, token and key are removed from this device. Your tasks stay in your gist, and you can connect again with your token and passphrase."
    choices={[{ label: 'Disconnect', value: 'disconnect', danger: true }]}
    onchoose={onDisconnectChoice}
  />
{/if}
