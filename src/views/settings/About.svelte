<!--
  Settings › About My Tasks: links to the website's pages, each in a new tab,
  then Problems on this device (FR-25.2): the last problems logged here, kept
  on this device only, with Copy All and Clear.
-->
<script lang="ts">
  import SiteLink from '../../components/SiteLink.svelte';
  import { hrefFor } from '../../lib/state/route';
  import { COMMUNITY } from '../../lib/website';
  import { problems } from '../../lib/state/problems.svelte';
  import { PROBLEMS_KEPT, SOURCE_NAMES, logText, problemTime } from '../../lib/model/problems';

  /** Copy All's result. */
  let note = $state('');

  async function copyAll(): Promise<void> {
    try {
      await navigator.clipboard.writeText(logText(problems.log));
      note = 'Copied.';
    } catch {
      note = "Couldn't copy. Select the list and copy it instead.";
    }
  }
</script>

<section aria-labelledby="about-heading">
  <h2 id="about-heading">About My Tasks</h2>
  <p class="help">Each opens in a new tab.</p>
  <ul class="about">
    <li><SiteLink page="home">Website</SiteLink></li>
    <li><SiteLink page="guide">Guide</SiteLink></li>
    <li><SiteLink page="book">The book: My Tasks, Your Way</SiteLink></li>
    <li><SiteLink page="limitations">Risks and limitations</SiteLink></li>
    <li><SiteLink page="privacy">Privacy</SiteLink></li>
    <li><SiteLink page="security">Security</SiteLink></li>
    <li><a href={COMMUNITY} target="_blank" rel="noopener noreferrer">Community (r/mytasksfyi)</a></li>
  </ul>
</section>

<section aria-labelledby="problems-heading">
  <h2 id="problems-heading">Problems on this device</h2>
  {#if problems.log.length}
    <ol class="problems">
      {#each problems.log as p (p.at + p.where)}
        <li>
          <span class="when">{problemTime(p.at)} · {p.version}</span>
          <span class="what">{SOURCE_NAMES[p.where]}</span>
          <code>{p.message}</code>
        </li>
      {/each}
    </ol>
    <div class="sync-buttons">
      <button type="button" class="outline" onclick={() => void copyAll()}>Copy All</button>
      <button type="button" class="outline" onclick={() => ((note = ''), problems.clear())}>Clear</button>
    </div>
    {#if note}<p class="help" role="status">{note}</p>{/if}
  {:else}
    <p class="none">None.</p>
  {/if}
  <p class="help">
    The last {PROBLEMS_KEPT} problems on this device, newest first. They're kept on this device only and aren't synced. To report one,
    copy it into the Details of <a href={hrefFor({ kind: 'settings', category: 'contact' })}>Questions, Problems, Suggestions?</a>.
  </p>
</section>

<style>
  .problems {
    list-style: none;
    margin: 6px 0 10px;
    padding: 0;
    font-size: 13px;
  }
  .problems li {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 0;
    border-bottom: 1px solid var(--rule);
  }
  .when {
    color: var(--text-3);
  }
  code {
    font-size: 12px;
    overflow-wrap: anywhere;
    user-select: text;
  }
  .help a {
    color: var(--accent-text);
  }
  .none {
    font-size: 14px;
    margin: 4px 0;
  }
</style>
