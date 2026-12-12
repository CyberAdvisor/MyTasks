<!--
  Settings › Calendar and reminders (FR-21.3): once the Mac helper has written
  this gist's calendar file, show or hide its events, when it last wrote them,
  whether reminders are on, or why they can't be read; with the helper's
  setup marker, only that it must be set up for this gist; with no file, only
  a pointer to the Guide's setup. With the helper's status (1.28.0), when it
  last checked in, and each problem it reports, or that it has gone quiet,
  with what to do. With reminders on, Resync Reminders (1.28.0), and where
  the last one stands; a helper too old to do it is asked to be updated.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import SiteLink from '../../components/SiteLink.svelte';
  import { settings } from '../../lib/state/live';
  import * as repo from '../../lib/db/repo';
  import { calendar, helperState, remindersOn } from '../../lib/calendar/calendar';
  import { formatTimestamp } from '../../lib/model/dates';
  import { PAUSED, helperNoticeList, helperStatus } from '../../lib/calendar/helperStatus';
  import { resyncRequested, resyncState } from '../../lib/reminders/resync';
  import { ticksProblem } from '../../lib/reminders/ticks';
  import { errorText, whenSynced } from '../../lib/sync/messages';
  import { sync } from '../../lib/sync/sync.svelte';

  /** Whether the Mac helper has written this gist's calendar file (the section's three states). */
  let helper = $derived(helperState($calendar));
  let resync = $derived(resyncState($resyncRequested, $helperStatus));
  let resyncBusy = $state(false);
  let resyncError = $state('');

  async function askResync(): Promise<void> {
    resyncBusy = true;
    resyncError = '';
    try {
      await sync.requestResync();
    } catch (e) {
      resyncError = errorText(e);
    } finally {
      resyncBusy = false;
    }
  }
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
        Events, reminders and ticks from Reminders are paused. {PAUSED} On your Mac, run the calendar helper’s setup again
        with the new passphrase.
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
        {notice.text}
        <SiteLink page="guideCalendar" hash={notice.hash ?? 'check'}>{notice.hash === 'update' ? 'Update the helper' : 'Check that it’s working'}</SiteLink>
      </p>
    {/each}
    {#if $ticksProblem === 'passphrase' && !$helperStatus?.problems.includes('passphrase')}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--danger)" /> Tasks ticked in Reminders aren’t being completed here: the
        calendar helper on your Mac still uses the old passphrase. Run its setup again on the Mac with the new one.
      </p>
    {:else if $ticksProblem === 'unreadable'}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--danger)" /> Tasks ticked in Reminders aren’t being completed here: the
        helper’s ticks file couldn’t be read. Update the calendar helper on your Mac (copy its two files again), and
        complete those tasks in My Tasks meanwhile.
      </p>
    {:else if $ticksProblem === 'device'}
      <p class="sync-problem" role="alert">
        <Icon name="alert" size={15} color="var(--danger)" /> Tasks ticked in Reminders couldn’t be completed on this
        device. Reload My Tasks. If it keeps happening, open Something went wrong at the bottom of the sidebar and use
        Report it.
      </p>
    {/if}
    {#if $helperStatus}
      <p class="help">Your Mac last checked in {formatTimestamp($helperStatus.checkedAt)}.</p>
    {/if}
    {#if $remindersOn}
      <p class="help">
        Your tasks’ reminders go to Apple Reminders, through the calendar helper on your Mac. To stop them or use another
        list, run the helper’s setup again on the Mac. <SiteLink page="guideCalendar" hash="again">When to run setup again</SiteLink>
      </p>
      {#if $helperStatus}
        <p class="help">
          If Reminders and My Tasks disagree (a reminder deleted, ticked or changed in Reminders while its task is still
          open), Resync Reminders puts every reminder back as My Tasks has it. Flags such as Urgent stay.
          <SiteLink page="guideReminders" hash="resync">Resync Reminders</SiteLink>
        </p>
        <p class="sync-buttons">
          <button type="button" class="outline" disabled={resyncBusy} onclick={() => void askResync()}>Resync Reminders</button>
        </p>
        {#if resyncError}
          <p class="sync-problem" role="alert"><Icon name="alert" size={15} color="var(--danger)" /> {resyncError}</p>
        {:else if resync.kind === 'waiting'}
          <p class="help" role="status">Resync asked for {whenSynced(resync.at)}. Your Mac does it at its next reading, and this says when it’s done.</p>
        {:else if resync.kind === 'done'}
          <p class="help" role="status">Reminders resynced {whenSynced(resync.at)}.</p>
        {/if}
      {:else}
        <p class="help">
          To resync your reminders from here, update the helper on your Mac: copy its two files again and run its shortcut.
          <SiteLink page="guideCalendar" hash="update">Update the helper</SiteLink>
        </p>
      {/if}
    {/if}
    <p class="help">
      Events come from the calendars on your Mac, through the calendar helper, encrypted in your gist like your tasks.
      They are read-only here. <SiteLink page="guideCalendar" hash="setup">Set up the calendar helper</SiteLink>
    </p>
  {/if}
</section>
