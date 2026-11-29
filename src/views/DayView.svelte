<!--
  A day of the sidebar calendar (FR-24.3), at `#/day/<date>`; today is Today.

  A past day: its Daily Note (editable, FR-24.1), then "Completed that day",
  the tasks completed or canceled on it, grouped by project in sidebar order
  as Today's Group By Project, each group by priority, then newest first
  (`completedGroups`), each opening without being reopened (FR-24.4). A later
  day: its calendar events, its Daily Note, written ahead, then the tasks
  Scheduled lists on it, in Scheduled's order. The note shows only while this
  device has Daily Notes on. No tag bar. The header's icon is Completed's for a
  past day and Scheduled's for a later one, as the sidebar draws them.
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
  import { containerLabel, headingLabel } from '../lib/labels';
  import { LOCALE, parseLocalDate } from '../lib/model/dates';
  import { LIST_META } from '../lib/listMeta';
  import { completedGroups, scheduledOn } from '../lib/model/lists';
  import { startsOf } from '../lib/state/rowLimit.svelte';
  import type { LocalDate, Todo } from '../lib/model/types';

  let { date }: { date: LocalDate } = $props();

  const TITLE = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'short', day: 'numeric' });

  let s = $derived($listSnapshot);
  let ref = $derived($todayDate);
  let past = $derived(date < ref);
  let groups = $derived(past ? completedGroups(s, date) : []);
  let starts = $derived(startsOf(groups.map((g) => g.todos.length)));
  let todos = $derived(past ? [] : scheduledOn(s, ref, date));
  let title = $derived(TITLE.format(parseLocalDate(date)));
  let label = $derived((t: Todo) => containerLabel(t, s));
  let meta = $derived(LIST_META[past ? 'logbook' : 'scheduled']);
</script>

<a class="back" href={hrefFor({ kind: 'list', list: 'today' })}>‹ Today</a>
<ViewHeader {title}>
  {#snippet icon()}<Icon name={meta.icon} size={28} color={meta.color} />{/snippet}
</ViewHeader>

{#if past}
  {#if $dailyNotesOn}<DailyNote {date} />{/if}
  <h2 class="completed">Completed that day</h2>
  {#each groups as g, i (g.key)}
    <TodoList todos={g.todos} start={starts[i]} {ref} mode="logbook" title={g.title} subtitle={g.subtitle} label={(t) => headingLabel(t, s)} />
  {/each}
  {#if !groups.length}<p class="none">No tasks were completed this day.</p>{/if}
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
  /* Over the day's project groups, as Scheduled's day titles. */
  .completed {
    margin: 14px 0 8px;
    padding: 0 8px;
    font-size: 16px;
    font-weight: 600;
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
