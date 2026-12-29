<!--
  Settings (FR-25.1), by category: General, Sync and gists, Your data, Lists
  and priorities, Tags and contexts, Calendar and reminders, Questions,
  Problems, Suggestions? and About My Tasks (`SETTINGS_CATEGORIES`), each its own page at `#/settings/<id>`
  (views/settings/). On a Mac or iPad the category list sits on the left, the
  open category on the right, `#/settings` opening General; on a phone
  `#/settings` is the list alone, and a category is its own page with
  ‹ Settings back. Up and Down move through the list. Changes save as soon as
  a field is left or a switch is flipped.

  The sections' shared look is here, for every category (`.settings-page`).
-->
<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import ViewHeader from '../components/ViewHeader.svelte';
  import General from './settings/General.svelte';
  import Sync from './settings/Sync.svelte';
  import Data from './settings/Data.svelte';
  import Lists from './settings/Lists.svelte';
  import Tags from './settings/Tags.svelte';
  import Calendar from './settings/Calendar.svelte';
  import Contact from './settings/Contact.svelte';
  import About from './settings/About.svelte';
  import { SETTINGS_CATEGORIES, categoryName, type SettingsCategory } from '../lib/model/settingsCategories';
  import { go, hrefFor, route } from '../lib/state/route';

  /** The category in the address, if any: none is the list alone on a phone, General beside it elsewhere. */
  let chosen = $derived($route.kind === 'settings' ? $route.category : undefined);
  let open = $derived<SettingsCategory>(chosen ?? 'general');

  /** Up and Down move through the category list, opening each. */
  function onNavKey(e: KeyboardEvent, i: number) {
    const next = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : -1;
    if (next < 0 || next >= SETTINGS_CATEGORIES.length) return;
    e.preventDefault();
    const id = SETTINGS_CATEGORIES[next].id;
    go({ kind: 'settings', category: id });
    document.querySelector<HTMLElement>(`.categories a[data-category="${id}"]`)?.focus();
  }
</script>

<div class="settings-page" class:chosen={chosen !== undefined}>
  <div class="list-header">
    <ViewHeader title="Settings">
      {#snippet icon()}<Icon name="settings" size={26} color="var(--text-2)" />{/snippet}
    </ViewHeader>
  </div>
  <div class="page-header">
    <ViewHeader title={categoryName(open)} back={{ href: hrefFor({ kind: 'settings' }), label: 'Settings' }}>
      {#snippet icon()}<Icon name="settings" size={26} color="var(--text-2)" />{/snippet}
    </ViewHeader>
  </div>
  <div class="layout">
    <nav class="categories" aria-label="Settings categories">
      {#each SETTINGS_CATEGORIES as c, i (c.id)}
        <a
          href={hrefFor({ kind: 'settings', category: c.id })}
          data-category={c.id}
          class:current={c.id === open}
          aria-current={c.id === open ? 'page' : undefined}
          onkeydown={(e) => onNavKey(e, i)}
        >
          <span class="name">{c.name}</span>
          <span class="summary">{c.summary}</span>
          <span class="chevron" aria-hidden="true"><Icon name="chevron-right" size={16} /></span>
        </a>
      {/each}
    </nav>
    <div class="content" aria-label={categoryName(open)} role="region">
      {#if open === 'general'}<General />
      {:else if open === 'sync'}<Sync />
      {:else if open === 'data'}<Data />
      {:else if open === 'lists'}<Lists />
      {:else if open === 'tags'}<Tags />
      {:else if open === 'calendar'}<Calendar />
      {:else if open === 'contact'}<Contact />
      {:else}<About />{/if}
    </div>
  </div>
</div>

<style>
  .layout {
    display: flex;
    gap: 32px;
    align-items: flex-start;
    margin-left: 38px;
  }
  .page-header {
    display: none;
  }
  .categories {
    flex: none;
    width: 220px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .categories a {
    display: grid;
    grid-template-columns: 1fr auto;
    padding: 8px 12px;
    border-radius: 8px;
    color: var(--text);
    text-decoration: none;
  }
  .categories a:hover {
    background: var(--hover-bg);
  }
  .categories a.current {
    background: var(--selected-bg);
  }
  .name {
    font-size: 15px;
    font-weight: 500;
  }
  .current .name {
    font-weight: 600;
  }
  .summary {
    grid-column: 1;
    font-size: 12px;
    color: var(--text-2);
    margin-top: 1px;
  }
  .chevron {
    display: none;
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
    color: var(--text-3);
  }
  .content {
    flex: 1;
    min-width: 0;
    max-width: 560px;
  }
  /* Phones: the list alone at #/settings, a category alone with ‹ Settings. */
  @media (max-width: 767px) {
    .layout {
      display: block;
      margin-left: 0;
    }
    .categories {
      width: auto;
      gap: 0;
      border: 1px solid var(--line);
      border-radius: 12px;
    }
    .categories a {
      min-height: 56px;
      align-content: center;
      padding: 8px 14px;
      border-radius: 0;
      border-bottom: 1px solid var(--rule);
    }
    .categories a:last-child {
      border-bottom: 0;
    }
    .categories a.current {
      background: none;
    }
    .name {
      font-size: 16px;
    }
    .summary {
      font-size: 13px;
    }
    .chevron {
      display: block;
    }
    .chosen .categories,
    .chosen .list-header,
    .settings-page:not(.chosen) .content {
      display: none;
    }
    .chosen .page-header {
      display: block;
    }
  }

  .settings-page :global(.about) {
    list-style: none;
    padding: 0;
    margin: 4px 0 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    font-size: 14px;
  }
  .settings-page :global(.about a) {
    color: var(--accent-text);
    text-decoration: none;
  }
  .settings-page :global(.about a:hover) {
    text-decoration: underline;
  }
  .settings-page :global(.sync-state),
  .settings-page :global(.sync-problem) {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 4px 0 6px;
    font-size: 15px;
  }
  .settings-page :global(.sync-problem) {
    color: var(--danger);
    font-size: 14px;
    line-height: 1.45;
  }
  .settings-page :global(.backup-done) {
    font-size: 14px;
    margin: 6px 0 4px;
  }
  /* Your Gists (FR-19.16): one row per gist on this device. */
  .settings-page :global(.gists) {
    list-style: none;
    margin: 6px 0 10px;
    padding: 0;
    max-width: 420px;
  }
  .settings-page :global(.gists li) {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--rule);
    font-size: 14px;
  }
  .settings-page :global(.gist-dot) {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 50%;
  }
  .settings-page :global(.gist-name) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .settings-page :global(.gist-open) {
    font-size: 12px;
    color: var(--text-3);
  }
  .settings-page :global(.gists button) {
    margin-left: auto;
  }
  .settings-page :global(.sync-buttons) {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 4px 0 2px;
  }
  /* Also the buttons inside ImportButton and ArchiveControls. */
  .settings-page :global(section .outline) {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--field);
    padding: 6px 12px;
    font-size: 13px;
  }
  .settings-page :global(section .outline:hover:not(:disabled)) {
    background: var(--hover-bg);
  }
  .settings-page :global(section .outline.danger) {
    color: var(--danger);
  }
  .settings-page :global(section) {
    margin: 0 0 32px;
  }
  .settings-page :global(h2) {
    font-size: 17px;
    margin: 0 0 8px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--rule);
  }
  .settings-page :global(h3) {
    font-size: 14px;
    margin: 18px 0 4px;
  }
  .settings-page :global(.overview) {
    border-collapse: collapse;
    font-size: 13px;
    margin: 6px 0 4px;
    font-variant-numeric: tabular-nums;
  }
  .settings-page :global(.overview caption) {
    text-align: left;
    font-weight: 600;
    margin-bottom: 2px;
  }
  .settings-page :global(.overview th),
  .settings-page :global(.overview td) {
    padding: 2px 14px 2px 0;
    text-align: right;
    font-weight: normal;
  }
  .settings-page :global(.overview thead th) {
    color: var(--text-3);
  }
  .settings-page :global(.overview tbody th) {
    text-align: left;
  }
  .settings-page :global(.help) {
    font-size: 13px;
    color: var(--text-3);
    margin: 4px 0 10px;
  }
  .settings-page :global(.rows) {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .settings-page :global(.rows li) {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
  }
  .settings-page :global(.rows .prio) {
    width: 30px;
    justify-content: center;
  }
  .settings-page :global(.text) {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 5px 8px;
    font-size: 14px;
    width: 220px;
    max-width: 100%;
  }
  .settings-page :global(.small) {
    padding: 4px 6px;
    font-size: 13px;
  }
  .settings-page :global(.setting-row select) {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 4px 8px;
    font: inherit;
    background: var(--bg);
    color: var(--text);
  }
  .settings-page :global(.setting-row) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 6px 0;
    font-size: 14px;
  }
  .settings-page :global(.switch-row) {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
    font-size: 14px;
  }
  .settings-page :global(.switch-row input) {
    appearance: none;
    width: 34px;
    height: 20px;
    border-radius: 999px;
    background: var(--switch-off);
    position: relative;
    flex: none;
    margin: 0;
    cursor: pointer;
    transition: background 0.15s;
  }
  .settings-page :global(.switch-row input::after) {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff; /* the knob stays white in both themes, as in macOS */
    transition: transform 0.15s;
  }
  .settings-page :global(.switch-row input:checked) {
    background: var(--accent);
  }
  .settings-page :global(.switch-row input:checked::after) {
    transform: translateX(14px);
  }
</style>
