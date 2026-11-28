<!--
  A day of the sidebar calendar (FR-24.3), at `#/day/<date>`; today is Today.

  A past day: its Daily Note (editable, FR-24.1), then "Completed that day",
  the tasks completed or canceled on it, newest first, each opening without
  being reopened (FR-24.4). A later day: its calendar events, its Daily Note,
  written ahead, then the tasks Scheduled lists on it, in Scheduled's order.
  The note shows only while this device has Daily Notes on. No grouping and
  no tag bar.
-->
<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import TodoList from '../components/TodoList.svelte';
  import ViewHeader from '../components/ViewHeader.svelte';
  import CalendarEvents from '../components/CalendarEvents.svelte';
  import DailyNote from '../components/DailyNote.svelte';
  import { dailyNotesOn } from '../lib/notes/setting';
  import { listSnapshot, todayDate } from '../lib/state/live';
  import { hrefFor } from '../lib/state/route';
  import { containerLabel } from '../lib/labels';
  import { LOCALE, parseLocalDate } from '../lib/model/dates';
  import { completedOn, scheduledOn } from '../lib/model/lists';
  import type { LocalDate, Todo } from '../lib/model/types';

  let { date }: { date: LocalDate } = $props();

  const TITLE = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'short', day: 'numeric' });

  let s = $derived($listSnapshot);
  let ref = $derived($todayDate);
  let past = $derived(date < ref);
  let todos = $derived(past ? completedOn(s, date) : scheduledOn(s, ref, date));
  let title = $derived(TITLE.format(parseLocalDate(date)));
  let label = $derived((t: Todo) => containerLabel(t, s));
</script>

<a class="back" href={hrefFor({ kind: 'list', list: 'today' })}>‹ Today</a>
<ViewHeader {title}>
  {#snippet icon()}<Icon name="calendar" size={28} color={past ? 'var(--text-2)' : 'var(--c-scheduled)'} />{/snippet}
</ViewHeader>

{#if past}
  {#if $dailyNotesOn}<DailyNote {date} />{/if}
  <TodoList {todos} {ref} mode="logbook" title="Completed that day" {label} />
  {#if !todos.length}<p class="none">No tasks were completed this day.</p>{/if}
{:else}
  <CalendarEvents day={date} label="Calendar events on {title}" />
  {#if $dailyNotesOn}<DailyNote {date} />{/if}
  <TodoList {todos} {ref} list="scheduled" title="Scheduled" {label} />
  {#if !todos.length}<p class="none">Nothing scheduled this day.</p>{/if}
{/if}

<style>
  .back {
    display: inline-block;
    font-size: 13px;
    margin-bottom: 6px;
  }
  .none {
    margin: 0 0 16px;
    font-size: 13px;
    color: var(--text-2);
  }
  /* On phones the header's own ‹ Lists leads back. */
  @media (max-width: 767px) {
    .back {
      display: none;
    }
  }
  @media print {
    .back,
    .none {
      display: none;
    }
  }
</style>
