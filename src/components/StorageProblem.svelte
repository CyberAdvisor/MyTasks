<!--
  Shown instead of the app when this device's storage couldn't be read at
  start-up (sync.startFailed, 1.28.0): what's wrong, what to do, Reload, the
  Guide, and Report it with the error.
-->
<script lang="ts">
  import { describeError, reportUrl, type Problem } from '../lib/model/problems';
  import { storageProblem } from '../lib/storageProblem';
  import { versionLabel } from '../lib/version';
  import SiteLink from './SiteLink.svelte';

  let { error }: { error: unknown } = $props();

  const text = $derived(storageProblem(error));
  const problem = $derived<Problem>({ at: Date.now(), version: versionLabel(), where: 'error', ...describeError(error) });
</script>

<main class="storage-problem" aria-labelledby="storage-title">
  <h1 id="storage-title">{text.title}</h1>
  <p>{text.intro}</p>
  <ol>
    {#each text.steps as step (step)}<li>{step}</li>{/each}
  </ol>
  <p class="actions">
    <button type="button" class="btn-primary" onclick={() => location.reload()}>Reload</button>
    <SiteLink page="guideTroubleshooting" hash={text.hash} class="btn-plain">Open the Guide</SiteLink>
    <a class="btn-plain" href={reportUrl(problem, navigator.userAgent)} target="_blank" rel="noopener noreferrer">Report it</a>
  </p>
  <p class="error">The browser’s error: <code>{problem.message}</code></p>
</main>

<style>
  .storage-problem {
    max-width: 560px;
    margin: 0 auto;
    padding: 48px 24px;
    line-height: 1.5;
  }
  h1 {
    font-size: 1.4rem;
    margin: 0 0 12px;
  }
  ol {
    padding-left: 1.3em;
  }
  li {
    margin: 6px 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 20px;
  }
  .error {
    margin-top: 24px;
    font-size: 0.85rem;
    color: var(--text-2);
  }
</style>
