<!--
  Settings › Calendar and reminders (FR-21.3): once the Mac helper has written
  this gist's calendar file, show or hide its events, when it last wrote them,
  whether reminders are on, or why they can't be read; with the helper's
  setup marker, only that it must be set up for this gist; with no file, only
  a pointer to the Guide's setup. With the helper's status (1.28.0), when it
  last checked in, and each problem it reports, or that it has gone quiet,
  with what to do.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import SiteLink from '../../components/SiteLink.svelte';
  import { settings } from '../../lib/state/live';
  import * as repo from '../../lib/db/repo';
  import { calendar, helperState, remindersOn } from '../../lib/calendar/calendar';
  import { formatTimestamp } from '../../lib/model/dates';
  import { helperNoticeList, helperStatus } from '../../lib/calendar/helperStatus';

  /** Whether the Mac helper has written this gist's calendar file (the section's three states). */
  let helper = $derived(helperState($calendar));
</script>

<section aria-labelledby="calendar-heading">
  <h2 id="calendar-heading">Calendar Events</h2>
  {#if helper === 'none'}
    <p class="help">
      Calendar events and reminders need the My Tasks helper on a Mac.
      <SiteLink page="guideCalendar" hash="setup">How to set it up</SiteLink>
    </p>
  {:else if helper === 'setup'}
    <p class="sync-problem" role="alert">
      <Icon name="alert" size={15} color="var(--danger)" /> Calendar events aren’t set up for this gist. On your Mac, run
      the calendar helper’s setup again.
    </p>
  {:else}
    <label class="switch-row">
      <input
        type="checkbox"
        role="switch"
        checked={$settings.showCalendarEvents}
        onchange={(e) => repo.setSetting('showCalendarEvents', e.currentTarget.checked)}
      />
      <span>Show calendar events in Today and Scheduled</span>
    </label>
    {#if $calendar.problem === 'passphrase' && !$helperStatus?.problems.includes('passphrase')}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--danger)" /> The calendar events were written with a different passphrase.
        On your Mac, run the calendar helper’s setup again.
      </p>
    {:else if $calendar.problem === 'unreadable'}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--danger)" /> The calendar events in your gist couldn’t be read. Update the
        calendar helper on your Mac.
      </p>
    {:else if $calendar.data && $calendar.updatedAt}
      <p class="help">
        Last updated {formatTimestamp($calendar.updatedAt)} · {$calendar.data.events.length}
        {$calendar.data.events.length === 1 ? 'event' : 'events'} from {$calendar.data.calendars.length}
        {$calendar.data.calendars.length === 1 ? 'calendar' : 'calendars'}
      </p>
    {:else}
      <p class="help">No calendar events yet.</p>
    {/if}
    {#each $helperNoticeList as notice (notice.line)}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--p2)" />
        {notice.text} <SiteLink page="guideCalendar" hash="check">Check that it’s working</SiteLink>
      </p>
    {/each}
    {#if $helperStatus}
      <p class="help">Your Mac last checked in {formatTimestamp($helperStatus.checkedAt)}.</p>
    {/if}
    {#if $remindersOn}
      <p class="help">
        Your tasks’ reminders go to Apple Reminders, through the calendar helper on your Mac. To stop them or use another
        list, run the helper’s setup again on the Mac. <SiteLink page="guideCalendar" hash="again">When to run setup again</SiteLink>
      </p>
    {/if}
    <p class="help">
      Events come from the calendars on your Mac, through the calendar helper, encrypted in your gist like your tasks.
      They are read-only here. <SiteLink page="guideCalendar" hash="setup">Set up the calendar helper</SiteLink>
    </p>
  {/if}
</section>
