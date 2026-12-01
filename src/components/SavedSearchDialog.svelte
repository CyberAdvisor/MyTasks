<!--
  Name a new saved search, or edit one (FR-15.1, FR-15.5, FR-18.6): its name,
  search text, the tags a to-do must carry, an optional context and the
  priorities it may have (any of those chosen, FR-15.1).
-->
<script lang="ts">
  import { settings, snapshot } from '../lib/state/live';
  import { bySortKey } from '../lib/model/order';
  import { contextsInOrder } from '../lib/model/contexts';
  import { isEmptyFilter, PRIORITY_CHOICES, priorityChoiceLabel } from '../lib/model/search';
  import type { SavedSearchFields } from '../lib/db/repo';
  import type { ID, PriorityChoice } from '../lib/model/types';

  let {
    title,
    initial,
    onsave,
    oncancel,
  }: {
    /** Dialog heading, e.g. "Save Search". */
    title: string;
    initial: SavedSearchFields;
    onsave: (fields: SavedSearchFields) => void;
    oncancel: () => void;
  } = $props();

  let dialog: HTMLDialogElement;
  // svelte-ignore state_referenced_locally
  let name = $state(initial.title);
  // svelte-ignore state_referenced_locally
  let query = $state(initial.query);
  // svelte-ignore state_referenced_locally
  let tagIds = $state<ID[]>([...initial.tagIds]);
  // svelte-ignore state_referenced_locally
  let contextId = $state<ID | null>(initial.contextId ?? null);
  // svelte-ignore state_referenced_locally
  let priorities = $state<PriorityChoice[]>([...(initial.priorities ?? [])]);

  let tags = $derived(bySortKey($snapshot.tags));
  let contexts = $derived(contextsInOrder($snapshot));
  let valid = $derived(name.trim() !== '' && !isEmptyFilter({ query, tagIds, contextId, priorities }));

  $effect(() => {
    dialog.showModal();
  });

  function toggle(id: ID) {
    tagIds = tagIds.includes(id) ? tagIds.filter((t) => t !== id) : [...tagIds, id];
  }

  function togglePriority(p: PriorityChoice) {
    priorities = priorities.includes(p) ? priorities.filter((x) => x !== p) : [...priorities, p];
  }

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (valid) onsave({ title: name, query, tagIds, contextId, priorities });
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="saved-title"
  oncancel={(e) => {
    e.preventDefault();
    oncancel();
  }}
>
  <form onsubmit={submit}>
    <h2 id="saved-title">{title}</h2>
    <label>
      <span>Name</span>
      <!-- svelte-ignore a11y_autofocus -->
      <input bind:value={name} autocomplete="off" autofocus />
    </label>
    <label>
      <span>Search for</span>
      <input bind:value={query} autocomplete="off" placeholder="Words to match" />
    </label>
    {#if tags.length}
      <fieldset>
        <legend>Only tasks tagged</legend>
        <div class="tags">
          {#each tags as tag (tag.id)}
            <button type="button" class="pill" aria-pressed={tagIds.includes(tag.id)} onclick={() => toggle(tag.id)}>
              {tag.title || 'Untitled'}
            </button>
          {/each}
        </div>
      </fieldset>
    {/if}
    {#if contexts.length}
      <fieldset>
        <legend>Only tasks in context</legend>
        <div class="tags">
          {#each contexts as c (c.id)}
            <button
              type="button"
              class="pill"
              aria-pressed={contextId === c.id}
              onclick={() => (contextId = contextId === c.id ? null : c.id)}
            >
              {c.title || 'Untitled'}
            </button>
          {/each}
        </div>
      </fieldset>
    {/if}
    <fieldset>
      <legend>Only tasks with priority</legend>
      <div class="tags">
        {#each PRIORITY_CHOICES as p (p)}
          {@const on = priorities.includes(p)}
          <button
            type="button"
            class="pill prio-choice"
            class:on
            style:--chip={p ? `var(--p${p})` : undefined}
            style:--chip-ink={p ? `var(--p${p}-ink)` : undefined}
            aria-pressed={on}
            onclick={() => togglePriority(p)}
          >
            {#if p}<span class="dot" aria-hidden="true"></span>{/if}
            {priorityChoiceLabel(p, $settings.priorityLabels)}
          </button>
        {/each}
      </div>
    </fieldset>
    {#if !valid}
      <p class="hint">
        {name.trim() ? 'Enter words to search for, or pick a tag, context or priority.' : 'Enter a name.'}
      </p>
    {/if}
    <div class="actions">
      <button type="button" class="btn-plain" onclick={oncancel}>Cancel</button>
      <button type="submit" class="save" disabled={!valid}>Save</button>
    </div>
  </form>
</dialog>

<style>
  dialog {
    border: 0;
    border-radius: 12px;
    padding: 20px 22px 16px;
    max-width: 420px;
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
  label,
  fieldset {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0 0 12px;
    font-size: 13px;
    color: var(--text-2);
  }
  fieldset {
    border: 0;
    padding: 0;
  }
  legend {
    padding: 0;
    margin-bottom: 4px;
  }
  input {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 7px 9px;
    font-size: 14px;
    color: var(--text);
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .pill {
    border: 1px solid var(--line);
    background: var(--field);
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 12px;
    color: var(--text-2);
  }
  .pill[aria-pressed='true'] {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
  /* A priority shows its colour as a dot, and fills with it when chosen (FR-14.16). */
  .prio-choice {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .prio-choice .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--chip);
  }
  .prio-choice.on[style] {
    background: var(--chip);
    border-color: var(--chip);
    color: var(--chip-ink);
    font-weight: 600;
  }
  .prio-choice.on .dot {
    display: none;
  }
  .hint {
    margin: 0 0 10px;
    font-size: 12px;
    color: var(--text-3);
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .save {
    border: 0;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
    padding: 8px 14px;
    font-weight: 600;
  }
  .save:disabled {
    opacity: 0.5;
  }
</style>
