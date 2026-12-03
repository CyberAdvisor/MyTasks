<!--
  First-run setup (FR-19.1 to FR-19.3, FR-19.6). Shown instead of the app
  until this device is connected to a GitHub Gist.
  1. Token: checked, then the account is searched for My Tasks gists. Connect
     waits until the user ticks that they have read the risks and limitations
     on the website; the acknowledgment is kept on this device.
  2. None found: choose a passphrase; a new secret gist is made from this
     device's list. One found: enter its passphrase. Several: choose one
     first, listed by name (read from each gist's description). Only invalid
     ones: they are left alone; Start a New Gist.
  3. Name this gist (FR-19.2): a new gist always, and an existing one only
     while it has no name (shown as Default), once. Required, with a colour.
     A new gist is made with its name; an existing one gets it as a synced
     setting, which its first sync here writes into the gist.
-->
<script lang="ts">
  import { LOCALE } from '../lib/model/dates';
  import Logo from './Logo.svelte';
  import VersionLink from './VersionLink.svelte';
  import InstallFirst from './InstallFirst.svelte';
  import { install } from '../lib/pwa/install.svelte';
  import { installFirst } from '../lib/pwa/platform';
  import { MIN_PASSPHRASE } from '../lib/sync/crypto';
  import { PASSPHRASE_TIP, errorText } from '../lib/sync/messages';
  import { createList, joinGist, lookUp, unlockGist, type FoundList, type UnlockedGist } from '../lib/sync/setup';
  import GistLabelFields from './GistLabelFields.svelte';
  import { DEFAULT_GIST_NAME, GIST_NAME_MAX, gistNameProblem, type GistColour } from '../lib/model/settings';
  import * as repo from '../lib/db/repo';
  import { sync } from '../lib/sync/sync.svelte';
  import type { Acknowledgment } from '../lib/sync/device';
  import { nowIso } from '../lib/model/ids';
  import { LIMITATIONS_UPDATED } from '../lib/website';
  import SiteLink from './SiteLink.svelte';

  /** Token page on GitHub with the gist scope and a name filled in. */
  const NEW_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=My%20Tasks';

  type Step = 'token' | 'create' | 'choose' | 'unlock' | 'invalid' | 'name';

  let step = $state<Step>('token');
  let token = $state('');
  let passphrase = $state('');
  let confirm = $state('');
  let lists = $state<FoundList[]>([]);
  let chosen = $state<string | null>(null);
  let busy = $state(false);
  let error = $state('');
  let showHelp = $state(false);
  /** The existing gist opened at Unlock while it has no name yet. Raw: it holds a CryptoKey. */
  let unlocked = $state.raw<UnlockedGist | null>(null);
  let name = $state('');
  let colour = $state<GistColour>('blue');
  /**
   * The risks and limitations checkbox: when it was ticked, or null. Raw
   * state: it is stored in IndexedDB as is, which can't hold Svelte's proxies.
   */
  let acknowledged = $state.raw<Acknowledgment | null>(null);

  function acknowledge(e: Event) {
    acknowledged = (e.target as HTMLInputElement).checked
      ? { at: nowIso(), limitationsUpdated: LIMITATIONS_UPDATED }
      : null;
  }

  /** Run a step's action, showing its error in the form. */
  async function run(action: () => Promise<void>) {
    error = '';
    busy = true;
    try {
      await action();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  function connect(e: SubmitEvent) {
    e.preventDefault();
    if (!acknowledged) return;
    void run(async () => {
      const found = await lookUp(token.trim());
      passphrase = confirm = '';
      if (found.kind === 'none') step = 'create';
      else if (found.kind === 'invalid') step = 'invalid';
      else {
        lists = found.lists;
        chosen = found.lists[0].id;
        step = found.lists.length > 1 ? 'choose' : 'unlock';
      }
    });
  }

  function create(e: SubmitEvent) {
    e.preventDefault();
    if (passphrase.length < MIN_PASSPHRASE) error = `Use at least ${MIN_PASSPHRASE} characters.`;
    else if (passphrase !== confirm) error = 'The passphrases don’t match.';
    else {
      error = '';
      unlocked = null;
      step = 'name';
    }
  }

  /** Open the chosen gist; one with a name connects now, one without is named first. */
  function unlock(e: SubmitEvent) {
    e.preventDefault();
    void run(async () => {
      const gist = await unlockGist(token.trim(), chosen!, passphrase);
      if (gist.label.name) return sync.connected(await joinGist(token.trim(), gist, acknowledged!));
      unlocked = gist;
      step = 'name';
    });
  }

  /** Connect with the name and colour: a new gist is made with them, an existing one is given them. */
  function connectNamed(e: SubmitEvent) {
    e.preventDefault();
    const problem = gistNameProblem(name, []);
    if (problem) return void (error = problem);
    const label = { name: name.trim(), colour };
    void run(async () => {
      if (!unlocked) return sync.connected(await createList(token.trim(), passphrase, acknowledged!, label));
      const config = await joinGist(token.trim(), unlocked, acknowledged!);
      // A synced setting: the first sync writes it into the gist, merged like any change.
      await repo.setSetting('gistLabel', label);
      sync.connected(config);
    });
  }

  /** Back from the name step to the passphrase it followed. */
  function backFromName() {
    error = '';
    step = unlocked ? 'unlock' : 'create';
    unlocked = null;
  }

  function choose(e: SubmitEvent) {
    e.preventDefault();
    error = '';
    step = 'unlock';
  }

  /** "Nov 11, 2026 at 2:41 PM". */
  function updated(iso: string): string {
    const d = new Date(iso);
    return `${d.toLocaleDateString(LOCALE, { month: 'short', day: 'numeric', year: 'numeric' })} at ${d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })}`;
  }
</script>

{#snippet errorLine()}
  {#if error}<p class="form-error" role="alert">⚠ {error}</p>{/if}
{/snippet}

<div class="setup">
  <div class="box">
    <div class="brand">
      <Logo size={44} />
      <div>
        <h1>My Tasks</h1>
        <p class="sub">Plan. Do. Succeed.</p>
      </div>
    </div>

    {#if step === 'token'}
      {#if installFirst(install.browser, install.standalone)}<InstallFirst />{/if}
      <form onsubmit={connect}>
        <p>
          Welcome. My Tasks keeps your tasks in the cloud, in your own GitHub account, encrypted with a passphrase
          you choose before they leave this device, so they’re the same on all your devices. GitHub calls this
          storage a gist, the word the app uses for it. Connect your GitHub account to get started.
          <SiteLink page="home">What is My Tasks?</SiteLink>
        </p>
        <label class="form-label" for="setup-token">Personal access token (classic, gist scope)</label>
        <input id="setup-token" class="form-field" type="password" bind:value={token} autocomplete="off" spellcheck="false" />
        <button type="button" class="link" aria-expanded={showHelp} onclick={() => (showHelp = !showHelp)}>
          How to get a token {showHelp ? '▾' : '›'}
        </button>
        {#if showHelp}
          <ol class="help">
            <li>
              Open <a href={NEW_TOKEN_URL} target="_blank" rel="noopener noreferrer">GitHub’s new token page</a> and sign in.
              It opens with the name “My Tasks” and the <b>gist</b> box ticked.
            </li>
            <li>Choose when it expires, such as a year. GitHub also removes tokens that go unused for a year.</li>
            <li>Leave only <b>gist</b> ticked, then click <b>Generate token</b>.</li>
            <li>Copy the token (it starts with <code>ghp_</code>) and paste it above.</li>
          </ol>
        {/if}
        <label class="ack">
          <input type="checkbox" checked={acknowledged !== null} onchange={acknowledge} />
          <span>
            I have read and understand the <SiteLink page="limitations">risks and limitations</SiteLink> of My Tasks,
            including that a forgotten passphrase can’t be recovered.
          </span>
        </label>
        <div class="actions">
          <button type="submit" class="btn-primary" disabled={busy || !token.trim() || !acknowledged}>
            {busy ? 'Connecting…' : 'Connect'}
          </button>
        </div>
        {@render errorLine()}
        <p class="note">
          Your token stays on this device and is sent only to GitHub. A token with the gist permission can read,
          change and delete everything stored as gists in your GitHub account, not only My Tasks’, so keep it
          private. You don’t need to keep a copy of it: you can make a new one at any time. The first time you
          connect, the app stores your tasks in your GitHub account, asks you to name them, and finds them again
          on your other devices.
        </p>
      </form>
    {:else if step === 'create'}
      <form onsubmit={create}>
        <p>Choose a passphrase. Your tasks are encrypted with it before they leave this device.</p>
        <label class="form-label" for="setup-pass">Passphrase</label>
        <input id="setup-pass" class="form-field" type="password" bind:value={passphrase} autocomplete="new-password" />
        <p class="note tip">{PASSPHRASE_TIP}</p>
        <label class="form-label" for="setup-confirm">Confirm passphrase</label>
        <input id="setup-confirm" class="form-field" type="password" bind:value={confirm} autocomplete="new-password" />
        <p class="note">
          Keep your passphrase in a password manager or write it down: you’ll need it on your other devices, and
          it can’t be recovered. Each device asks for it once. If you forget it, the gist can’t be read, but a
          connected device can set a new one in Settings.
        </p>
        <div class="actions">
          <button type="submit" class="btn-primary" disabled={busy}>Continue</button>
        </div>
        {@render errorLine()}
      </form>
    {:else if step === 'choose'}
      <form onsubmit={choose}>
        <p>More than one My Tasks gist was found in your GitHub account. Choose the one to use. The others are left unchanged.</p>
        <fieldset>
          <legend class="visually-hidden">My Tasks lists</legend>
          {#each lists as list (list.id)}
            <label class="choice">
              <input type="radio" name="gist" value={list.id} bind:group={chosen} />
              <span>
                <span class="gist-name" class:unnamed={!list.name}>{list.name ?? DEFAULT_GIST_NAME}</span>
                <small>Updated {updated(list.updatedAt)} · gist {list.id.slice(0, 8)}…</small>
              </span>
            </label>
          {/each}
        </fieldset>
        <p class="note">
          Names are read from each gist's description. A gist with no name shows as {DEFAULT_GIST_NAME} and is named
          after its passphrase.
        </p>
        <div class="actions">
          <button type="submit" class="btn-primary">Use This Gist</button>
        </div>
      </form>
    {:else if step === 'unlock'}
      <form onsubmit={unlock}>
        <p>A My Tasks gist was found in your GitHub account. Enter its passphrase to use it on this device.</p>
        <label class="form-label" for="setup-unlock">Passphrase</label>
        <input id="setup-unlock" class="form-field" type="password" bind:value={passphrase} autocomplete="current-password" />
        <p class="note">Anything already on this device is merged into it.</p>
        <div class="actions">
          <button type="submit" class="btn-primary" disabled={busy || !passphrase}>{busy ? 'Unlocking…' : 'Unlock'}</button>
        </div>
        {@render errorLine()}
      </form>
    {:else if step === 'name'}
      <form onsubmit={connectNamed}>
        <h2 class="step-title">Name this gist</h2>
        <p>
          {unlocked
            ? 'This gist has no name yet. Give it a name and colour, so you can tell it apart from other gists you add later. You can change both in Settings › Sync and gists.'
            : 'Give your new gist a name and colour, so you can tell it apart from other gists you add later. You can change both in Settings › Sync and gists.'}
        </p>
        <GistLabelFields bind:name bind:colour />
        <p class="note">
          Up to {GIST_NAME_MAX} characters. The name is kept in the gist's description on GitHub, where it can be read;
          your tasks stay encrypted.
        </p>
        <div class="actions">
          <button type="button" class="btn-plain" disabled={busy} onclick={backFromName}>Back</button>
          <button type="submit" class="btn-primary" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
        </div>
        {@render errorLine()}
      </form>
    {:else}
      <p>Your My Tasks gist holds a file that isn’t a valid My Tasks file. It was not changed.</p>
      <div class="actions">
        <button type="button" class="btn-primary" onclick={() => ((step = 'create'), (error = ''))}>Start a New Gist</button>
      </div>
      {@render errorLine()}
    {/if}

    {#if step !== 'token'}
      <button type="button" class="link back" onclick={() => ((step = 'token'), (error = ''))}>‹ Use a different token</button>
    {/if}
    <p class="version-line"><VersionLink /></p>
  </div>
</div>

<style>
  .version-line {
    margin: 28px 0 0;
  }
  .setup {
    height: 100%;
    overflow-y: auto;
    background: var(--bg);
    display: flex;
    justify-content: center;
    padding: calc(56px + env(safe-area-inset-top)) 16px 40px;
    box-sizing: border-box;
  }
  .box {
    width: min(440px, 100%);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 28px;
  }
  h1 {
    margin: 0;
    font-size: 24px;
  }
  .sub {
    margin: 0;
    font-size: 13px;
    color: var(--text-3);
  }
  p {
    margin: 0 0 18px;
    font-size: 15px;
    line-height: 1.55;
  }
  .note {
    font-size: 13px;
    color: var(--text-3);
    line-height: 1.5;
    margin: 18px 0 0;
  }
  form .note:not(:last-child) {
    margin: 0 0 18px;
  }
  /* The passphrase tip sits close under its field. */
  form .note.tip {
    margin: -8px 0 14px;
    font-size: 12px;
  }
  .link {
    border: 0;
    background: transparent;
    padding: 0;
    color: var(--accent-text);
    font-size: 13px;
    margin: -6px 0 16px;
  }
  .back {
    margin: 22px 0 0;
  }
  .help {
    margin: -8px 0 18px;
    padding-left: 20px;
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-2);
  }
  .help a,
  p :global(a),
  .ack :global(a) {
    color: var(--accent-text);
  }
  .ack {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin: 4px 0 18px;
    font-size: 14px;
    line-height: 1.45;
    color: var(--text-2);
  }
  .ack input {
    flex: none;
    width: 16px;
    height: 16px;
    margin: 2px 0 0;
    accent-color: var(--accent);
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .step-title {
    margin: 0 0 8px;
    font-size: 17px;
    font-weight: 600;
  }
  .gist-name {
    font-weight: 600;
  }
  /* A gist with no name, shown as Default. */
  .gist-name.unnamed {
    color: var(--text-3);
  }
  fieldset {
    border: 0;
    margin: 0 0 16px;
    padding: 0;
  }
  .choice {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 10px 12px;
    border: 1px solid var(--rule);
    border-radius: 8px;
    margin-bottom: 8px;
    font-size: 15px;
  }
  .choice small {
    display: block;
    margin-top: 2px;
    color: var(--text-3);
    font-size: 12px;
  }
</style>
