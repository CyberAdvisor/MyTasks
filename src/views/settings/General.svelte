<!--
  Settings › General (FR-25.1): Appearance (FR-V.3), Task Titles (FR-1.12) and
  the Daily Notes switch (FR-24.1), all kept on this device only.
-->
<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import SiteLink from '../../components/SiteLink.svelte';
  import { setTheme, theme } from '../../lib/state/theme';
  import { readTitles, setReadTitles } from '../../lib/titleEntry';
  import { dailyNotesOn, setDailyNotes } from '../../lib/notes/setting';
  import type { Theme } from '../../lib/model/settings';

  const THEME_OPTIONS: { value: Theme; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
</script>

<section aria-labelledby="appearance-heading">
  <h2 id="appearance-heading">Appearance</h2>
  <div class="setting-row">
    <span>Theme</span>
    <Segmented
      label="Theme"
      options={THEME_OPTIONS}
      value={$theme}
      onchange={(v) => setTheme(v)}
    />
  </div>
  <p class="help">System follows your device's light or dark setting.</p>
</section>

<section aria-labelledby="titles-heading">
  <h2 id="titles-heading">Task Titles</h2>
  <label class="switch-row">
    <input type="checkbox" role="switch" checked={$readTitles} onchange={(e) => setReadTitles(e.currentTarget.checked)} />
    <span>Read dates and details from task titles</span>
  </label>
  <p class="help">
    When you type a new task's title, or add to one, words such as “tomorrow 9am”, “by fri”, “every mon”, p1,
    #tag, @context and +Project set the task's Start Date, deadline, reminder, repeat, priority, tags, context and
    project. Words in
    quotes stay in the title. The words to be read are highlighted as you type: click one to keep it as text. This
    device only.
    <SiteLink page="guide" hash="title-words">How it reads titles</SiteLink>
  </p>
</section>

<section aria-labelledby="daily-notes-heading">
  <h2 id="daily-notes-heading">Daily Notes</h2>
  <label class="switch-row">
    <input type="checkbox" role="switch" checked={$dailyNotesOn} onchange={(e) => setDailyNotes(e.currentTarget.checked)} />
    <span>Show the calendar and daily notes</span>
  </label>
  <p class="help">
    A month calendar at the top of the sidebar, and a note in Today: a few lines about the day, one bullet per line,
    with bold, italic and links as in a task's notes. A click on a past day shows its note and the tasks completed
    that day; on a later day, what's scheduled. Each gist keeps
    its own notes, encrypted, in a file of their own beside the tasks. This device only: other devices keep syncing
    the notes, shown once switched on there.
  </p>
</section>
