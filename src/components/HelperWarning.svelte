<!--
  In Today and Scheduled, while the helper on the Mac is stopped or hasn't
  checked in (1.31.0): one calm line saying since when and what isn't
  arriving, with Fix opening Settings › Calendar and reminders. Only for what
  is in use here: calendar events shown, or reminders on. Not printed.
-->
<script lang="ts">
  import Icon from './Icon.svelte';
  import { calendar, minuteClock, remindersOn } from '../lib/calendar/calendar';
  import { downLine, helperDown } from '../lib/calendar/helperStatus';
  import { hrefFor } from '../lib/state/route';
  import { settings } from '../lib/state/live';

  let events = $derived($settings.showCalendarEvents && !!$calendar.data?.calendars.length);
  let line = $derived($helperDown ? downLine($helperDown, { events, reminders: $remindersOn }, $minuteClock) : null);
</script>

{#if line}
  <a class="helper-warning" href={hrefFor({ kind: 'settings', category: 'calendar' })}>
    <Icon name="alert" size={14} color="var(--p2)" />
    <span>{line} <span class="fix">Fix</span></span>
  </a>
{/if}

<style>
  .helper-warning {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 0 0 12px;
    font-size: 13px;
    line-height: 1.4;
    color: var(--text-2);
    text-decoration: none;
  }
  .helper-warning :global(svg) {
    flex: none;
    margin-top: 2px;
  }
  .fix {
    color: var(--accent-text);
  }
  @media print {
    .helper-warning {
      display: none;
    }
  }
</style>
