<!--
  The fields of a task being edited, in its card (FR-1.2): one bar of fixed
  slots, in the same order on every task and in the order Tab visits them:
  Start Date, Deadline, Priority, Tags, Reminder (while reminders are on, or
  one is set), Checklist and Context. An empty field shows its icon; a set
  one shows its value as a chip in the same slot, so the bar never
  rearranges. Each opens its picker, titled with the field's name and
  pointing at its button, which is highlighted while it's open; the owner
  saves the choice.

  - `fields`: the values shown.
  - `template`: a repeating task's template, which has no start date or
    deadline of its own, so their slots are left out (FR-4.1).
  - `reminderByTime`: the Reminder picker asks for a time only (FR-3.8).
  - `reminderField`: whether the Reminder slot shows (while reminders are
    on); a set reminder always shows.
  - `between`: drawn above the bar (the card's repeat line).
  - `trailing`: drawn at the bar's right end (the card's Move and ⋯; on a
    phone the card draws them beside the title instead).
  - `onfinish`: Return on a closed field button finishes (the card closes);
    Space, Down or a click opens its picker, as does Tab reaching it
    (focusCycle.ts).
  The open states are bindable, so a keyboard command can open a picker.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import Popover from './Popover.svelte';
  import WhenPicker from './WhenPicker.svelte';
  import DeadlinePicker from './DeadlinePicker.svelte';
  import ReminderPicker from './ReminderPicker.svelte';
  import TagPicker from './TagPicker.svelte';
  import PriorityMenu from './PriorityMenu.svelte';
  import ContextMenu from './ContextMenu.svelte';
  import { settings, snapshot } from '../lib/state/live';
  import { deadlineLabel, formatRelative } from '../lib/model/dates';
  import { reminderLabel } from '../lib/model/reminder';
  import { priorityLabel } from '../lib/model/settings';
  import { tagTitles } from '../lib/model/tags';
  import { contextTitle } from '../lib/model/contexts';
  import type { WhenChoice } from '../lib/db/repo';
  import type { ID, LocalDate, Priority } from '../lib/model/types';

  /** The values the bar shows. */
  export interface Fields {
    startDate: LocalDate | null;
    deferred: boolean;
    deadline: LocalDate | null;
    reminder: string | null;
    priority: Priority | null;
    contextId: ID | null;
    tagIds: ID[];
  }

  let {
    fields,
    ref,
    template = false,
    reminderByTime = false,
    reminderField,
    onwhen,
    ondeadline,
    onreminder,
    onpriority,
    oncontext,
    ontoggletag,
    onchecklist,
    onfinish,
    between,
    trailing,
    whenOpen = $bindable(false),
    deadlineOpen = $bindable(false),
    reminderOpen = $bindable(false),
    tagsOpen = $bindable(false),
  }: {
    fields: Fields;
    ref: LocalDate;
    template?: boolean;
    reminderByTime?: boolean;
    reminderField: boolean;
    onwhen: (choice: WhenChoice) => void;
    ondeadline: (deadline: LocalDate | null, moveWhen: boolean) => void;
    onreminder: (reminder: string | null) => void;
    onpriority: (p: Priority | null) => void;
    oncontext: (contextId: ID | null) => void;
    ontoggletag: (tagId: ID, on: boolean) => void;
    onchecklist: () => void;
    onfinish?: () => void;
    between?: Snippet;
    trailing?: Snippet;
    whenOpen?: boolean;
    deadlineOpen?: boolean;
    reminderOpen?: boolean;
    tagsOpen?: boolean;
  } = $props();

  let prioOpen = $state(false);
  let contextOpen = $state(false);

  let hasWhen = $derived(!template && (fields.deferred || fields.startDate !== null));
  let whenLabel = $derived(
    fields.deferred ? 'Deferred' : fields.startDate === null ? '' : fields.startDate <= ref ? 'Today' : formatRelative(fields.startDate, ref),
  );
  let tagNames = $derived(tagTitles(fields.tagIds, $snapshot));
  let contextName = $derived(contextTitle(fields.contextId, $snapshot));

  /**
   * On a closed field button, Return finishes (the owner closes the card) and
   * Down opens its picker, as Space does. Return inside an open picker, or on
   * its open button, keeps its own meaning.
   */
  function barKey(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.isComposing) return;
    if (e.key !== 'Enter' && e.key !== 'ArrowDown') return;
    const target = e.target;
    if (!(target instanceof HTMLButtonElement) || target.getAttribute('aria-expanded') !== 'false') return;
    // Only a field's own button: not Checklist, Move or ⋯, nor a control inside an open picker.
    if (!target.closest('[data-popover]') || target.closest('[data-popover-panel]')) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      target.click();
    } else if (onfinish) {
      e.preventDefault();
      onfinish();
    }
  }

  // Each choice closes its picker, then goes to the owner.
  function chooseWhen(choice: WhenChoice) {
    whenOpen = false;
    onwhen(choice);
  }
  function chooseDeadline(deadline: LocalDate | null, moveWhen: boolean) {
    deadlineOpen = false;
    ondeadline(deadline, moveWhen);
  }
  function chooseReminder(reminder: string | null) {
    reminderOpen = false;
    onreminder(reminder);
  }
  function choosePriority(p: Priority | null) {
    prioOpen = false;
    onpriority(p);
  }
  function chooseContext(contextId: ID | null) {
    contextOpen = false;
    oncontext(contextId);
  }
</script>

{#snippet whenPanel()}
  <WhenPicker startDate={fields.startDate} deferred={fields.deferred} deadline={fields.deadline} {ref} onchoose={chooseWhen} />
{/snippet}
{#snippet deadlinePanel()}
  <DeadlinePicker deadline={fields.deadline} when={fields.startDate} {ref} onchoose={chooseDeadline} />
{/snippet}
{#snippet reminderPanel()}
  <ReminderPicker reminder={fields.reminder} template={reminderByTime} startDate={fields.startDate} {ref} onchoose={chooseReminder} />
{/snippet}
{#snippet tagsPanel()}
  <TagPicker tagIds={fields.tagIds} ontoggle={ontoggletag} ondone={() => (tagsOpen = false)} />
{/snippet}
{#snippet prioPanel()}
  <PriorityMenu priority={fields.priority} onchoose={choosePriority} />
{/snippet}
{#snippet contextPanel()}
  <ContextMenu contextId={fields.contextId} onchoose={chooseContext} />
{/snippet}

{@render between?.()}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="bar" onkeydown={barKey}>
  <div class="slots">
    {#if !template}
      <Popover titled bind:open={whenOpen} label="Start Date" align="left">
        {#snippet trigger(toggle, open)}
          <button type="button" class={hasWhen ? 'chip' : 'icon-btn'} aria-label={hasWhen ? undefined : 'Start Date'} title="Start Date" aria-expanded={open} onclick={toggle}>
            {#if hasWhen}
              <Icon name={fields.deferred ? 'archive' : fields.startDate && fields.startDate <= ref ? 'star' : 'calendar'} size={12} />{whenLabel}
            {:else}
              <Icon name="calendar" size={16} />
            {/if}
          </button>
        {/snippet}
        {@render whenPanel()}
      </Popover>
      <Popover titled bind:open={deadlineOpen} label="Deadline" align="left">
        {#snippet trigger(toggle, open)}
          <button
            type="button"
            class={fields.deadline ? 'chip' : 'icon-btn'}
            class:due={!!fields.deadline && fields.deadline <= ref}
            aria-label={fields.deadline ? undefined : 'Deadline'}
            title="Deadline"
            aria-expanded={open}
            onclick={toggle}
          >
            {#if fields.deadline}
              <Icon name="flag" size={12} />Deadline: {deadlineLabel(fields.deadline, ref)}
            {:else}
              <Icon name="flag" size={16} />
            {/if}
          </button>
        {/snippet}
        {@render deadlinePanel()}
      </Popover>
    {/if}
    <Popover titled bind:open={prioOpen} label="Priority" align="left">
      {#snippet trigger(toggle, open)}
        <button
          type="button"
          class={fields.priority ? 'chip' : 'icon-btn'}
          aria-label={fields.priority ? `Priority: ${priorityLabel(fields.priority, $settings)}` : 'Priority'}
          title="Priority"
          aria-expanded={open}
          onclick={toggle}
        >
          {#if fields.priority}
            <span class="prio prio-{fields.priority}">{priorityLabel(fields.priority, $settings)}</span>
          {:else}
            <Icon name="priority" size={16} />
          {/if}
        </button>
      {/snippet}
      {@render prioPanel()}
    </Popover>
    <Popover titled bind:open={tagsOpen} label="Tags" align="left">
      {#snippet trigger(toggle, open)}
        <button
          type="button"
          class={tagNames.length ? 'chip tag-list' : 'icon-btn'}
          aria-label={tagNames.length ? 'Edit tags' : 'Tags'}
          title="Tags"
          aria-expanded={open}
          onclick={toggle}
        >
          {#if tagNames.length}
            {#each tagNames as name, i (i)}<span class="tag-pill">{name}</span>{/each}
          {:else}
            <Icon name="tag" size={16} />
          {/if}
        </button>
      {/snippet}
      {@render tagsPanel()}
    </Popover>
    {#if reminderField || fields.reminder}
      <Popover titled bind:open={reminderOpen} label="Reminder" align="left">
        {#snippet trigger(toggle, open)}
          <button
            type="button"
            class={fields.reminder ? 'chip reminder' : 'icon-btn'}
            aria-label={fields.reminder ? undefined : 'Reminder'}
            title="Reminder"
            aria-expanded={open}
            onclick={toggle}
          >
            {#if fields.reminder}
              <Icon name="bell" size={12} />{reminderLabel(fields.reminder, ref)}
            {:else}
              <Icon name="bell" size={16} />
            {/if}
          </button>
        {/snippet}
        {@render reminderPanel()}
      </Popover>
    {/if}
    <button type="button" class="icon-btn" aria-label="Add checklist" title="Checklist" onclick={onchecklist}>
      <Icon name="checklist" size={16} />
    </button>
    <Popover titled bind:open={contextOpen} label="Context" align="left">
      {#snippet trigger(toggle, open)}
        <button
          type="button"
          class={contextName ? 'chip' : 'icon-btn'}
          aria-label={contextName ? `Context: ${contextName}` : 'Context'}
          title="Context"
          aria-expanded={open}
          onclick={toggle}
        >
          {#if contextName}
            <Icon name="context" size={12} />{contextName}
          {:else}
            <Icon name="context" size={16} />
          {/if}
        </button>
      {/snippet}
      {@render contextPanel()}
    </Popover>
  </div>
  {#if trailing}<div class="trailing">{@render trailing()}</div>{/if}
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-left: 28px;
    padding-top: 6px;
    border-top: 1px solid var(--rule);
  }
  .slots,
  .trailing {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  .chip.due {
    color: var(--danger);
    font-weight: 600;
  }
  .chip.reminder {
    color: var(--accent-text);
  }
  .tag-list {
    gap: 4px;
  }
  .icon-btn {
    border: 0;
    background: transparent;
    padding: 8px;
    border-radius: var(--radius);
    display: inline-flex;
    color: var(--text-3);
  }
  .icon-btn:hover {
    background: var(--hover-bg);
  }
  /* The button whose picker is open, so it's clear which field is being set. */
  .icon-btn[aria-expanded='true'],
  .chip[aria-expanded='true'] {
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    color: var(--accent-text);
    box-shadow: inset 0 0 0 1.5px var(--accent);
  }
  /* On a phone the bar starts under the checkbox, so the seven slots fit one row (FR-1.2). */
  @media (max-width: 767px) {
    .bar {
      margin-left: 0;
    }
  }
</style>
