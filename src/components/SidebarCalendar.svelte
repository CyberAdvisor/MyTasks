<!--
  The sidebar calendar (FR-24.2), at the top of the sidebar and of the phone's
  Home screen of lists while Daily Notes is on: this month, Sunday first, with
  today filled, past days dimmed and the open day ringed; a blue dot on a day
  with a note, a grey dot on a later day with scheduled tasks. ‹ and › change
  month and a click on the month's name returns to this month; the arrow
  before it folds the calendar away, remembered on this device. A day opens
  its view (`#/day/<date>`); today opens Today. Arrow keys move between days.
-->
<script lang="ts">
  import Icon from './Icon.svelte';
  import { LOCALE, addDays, addMonths, formatMonth, monthGrid, monthStart, parseLocalDate } from '../lib/model/dates';
  import { scheduledDays } from '../lib/model/lists';
  import { dayNotes } from '../lib/notes/store';
  import { snapshot, todayDate } from '../lib/state/live';
  import { route, go } from '../lib/state/route';
  import { readFlag, writeFlag } from '../lib/state/flags';
  import type { LocalDate } from '../lib/model/types';

  const FOLDED_KEY = 'mytasks.calendarFolded';
  const DAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const FULL = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'long', day: 'numeric' });

  let folded = $state(readFlag(FOLDED_KEY));
  // svelte-ignore state_referenced_locally
  let month = $state(monthStart($todayDate));
  let grid = $state<HTMLDivElement>();

  let ref = $derived($todayDate);
  /** The day on screen: a day view's, or today's in Today. */
  let open = $derived<LocalDate | null>(
    $route.kind === 'day' ? $route.date : $route.kind === 'list' && $route.list === 'today' ? ref : null,
  );
  let weeks = $derived(monthGrid(month));
  let scheduled = $derived(scheduledDays($snapshot, ref));

  // Opening a day in another month (Quick Find, a link) shows that month.
  $effect(() => {
    if (open) month = monthStart(open);
  });

  function fold() {
    folded = !folded;
    writeFlag(FOLDED_KEY, folded);
  }

  function pick(d: LocalDate) {
    go(d === ref ? { kind: 'list', list: 'today' } : { kind: 'day', date: d });
  }

  /** What a day's dot says: a note, scheduled tasks, or nothing. */
  function mark(d: LocalDate): 'note' | 'scheduled' | null {
    if ($dayNotes.get(d)?.text) return 'note';
    return d > ref && scheduled.has(d) ? 'scheduled' : null;
  }

  function label(d: LocalDate): string {
    const m = mark(d);
    return FULL.format(parseLocalDate(d)) + (m === 'note' ? ', has a note' : m === 'scheduled' ? ', tasks scheduled' : '');
  }

  /** Arrow keys move focus by a day or a week, changing month as needed. */
  function onKey(e: KeyboardEvent, d: LocalDate) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(d, step);
    month = monthStart(next);
    requestAnimationFrame(() => grid?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus());
  }
</script>

<section class="calendar" aria-label="Calendar">
  <div class="head">
    <button
      type="button"
      class="fold"
      aria-expanded={!folded}
      aria-label={folded ? 'Show the calendar' : 'Fold the calendar'}
      onclick={fold}
    >
      <Icon name={folded ? 'chevron-right' : 'chevron-down'} size={12} />
    </button>
    <button type="button" class="month" title="This month" onclick={() => (month = monthStart(ref))}>{formatMonth(month)}</button>
    <span class="spacer"></span>
    {#if !folded}
      <button type="button" class="nav" aria-label="Previous month" onclick={() => (month = addMonths(month, -1))}>
        <Icon name="chevron-left" size={14} />
      </button>
      <button type="button" class="nav" aria-label="Next month" onclick={() => (month = addMonths(month, 1))}>
        <Icon name="chevron-right" size={14} />
      </button>
    {/if}
  </div>
  {#if !folded}
    <div class="grid" bind:this={grid} role="grid" aria-label={formatMonth(month)}>
      <div class="row" role="row">
        {#each DAY_NAMES as n, i (i)}<span class="dow" role="columnheader">{n}</span>{/each}
      </div>
      {#each weeks as week, wi (wi)}
        <div class="row" role="row">
          {#each week as d, di (di)}
            {#if d}
              {@const m = mark(d)}
              <button
                type="button"
                role="gridcell"
                class="day"
                class:today={d === ref}
                class:past={d < ref}
                class:open={d === open && d !== ref}
                data-date={d}
                aria-label={label(d)}
                aria-current={d === open ? 'date' : undefined}
                onclick={() => pick(d)}
                onkeydown={(e) => onKey(e, d)}
              >
                <span>{Number(d.slice(8))}</span>
                <span class="dot" class:note={m === 'note'} class:scheduled={m === 'scheduled'}></span>
              </button>
            {:else}
              <span class="day blank" role="gridcell"></span>
            {/if}
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .calendar {
    padding: 2px 8px 10px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-bottom: 4px;
  }
  .fold,
  .nav {
    border: 0;
    background: transparent;
    padding: 4px;
    border-radius: var(--radius);
    display: inline-flex;
    color: var(--text-2);
  }
  .spacer {
    flex-grow: 1;
  }
  .fold:hover,
  .nav:hover,
  .month:hover {
    background: var(--hover-bg);
  }
  .month {
    border: 0;
    background: transparent;
    padding: 2px 4px;
    border-radius: var(--radius);
    font-size: 13px;
    font-weight: 600;
    color: var(--text);
  }
  .row {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    justify-items: center;
  }
  .dow {
    font-size: 11px;
    color: var(--text-2);
    padding: 2px 0;
  }
  .day {
    width: 30px;
    height: 30px;
    border: 0;
    padding: 0;
    border-radius: 15px;
    background: transparent;
    color: var(--text);
    font-size: 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
  }
  .day:hover {
    background: var(--hover-bg);
  }
  .day.past {
    color: var(--text-2);
  }
  .day.today {
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
  }
  .day.open {
    color: var(--accent-text);
    font-weight: 600;
    box-shadow: inset 0 0 0 1.5px var(--accent);
  }
  .dot {
    width: 4px;
    height: 4px;
    border-radius: 2px;
  }
  .dot.note {
    background: var(--accent);
  }
  .today .dot.note {
    background: var(--on-accent);
  }
  .dot.scheduled {
    background: var(--text-3);
  }
  @media (max-width: 767px) {
    .day {
      width: 40px;
      height: 40px;
      border-radius: 20px;
      font-size: 15px;
    }
  }
  @media print {
    .calendar {
      display: none;
    }
  }
</style>
