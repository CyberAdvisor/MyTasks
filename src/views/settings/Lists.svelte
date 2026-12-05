<!--
  Settings › Lists and priorities (FR-25.1): Completed Items (when completed
  items move, FR-12.2, the two "move to the bottom" switches, FR-12.7,
  FR-7.5, and Show completed tasks in Today, FR-16.9), Unscheduled (FR-23.1), Priority Settings (P1–P5 labels and colours,
  FR-14.3 and FR-14.16, and the two automatic rules, FR-14.13) and Sequential
  Projects (FR-17.1).
-->
<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import SequentialTags from '../../components/SequentialTags.svelte';
  import PriorityColorPicker from '../../components/PriorityColorPicker.svelte';
  import { settings } from '../../lib/state/live';
  import { DEFAULT_PRIORITY_LABELS, PRIORITIES, UNSCHEDULED_LIMITS, cleanLabels, type MoveToCompleted } from '../../lib/model/settings';
  import { DEFAULT_PRIORITY_COLORS, samePriorityColors } from '../../lib/model/priorityColors';
  import * as repo from '../../lib/db/repo';
  import type { Priority } from '../../lib/model/types';

  const MOVE_OPTIONS: { value: MoveToCompleted; label: string }[] = [
    { value: 'immediately', label: 'Immediately' },
    { value: 'daily', label: 'Daily' },
    { value: 'manually', label: 'Manually' },
  ];

  /** Save one priority label; an empty label returns to its default (FR-14.3). */
  function saveLabel(p: Priority, input: HTMLInputElement) {
    const labels = [...$settings.priorityLabels];
    labels[p - 1] = input.value;
    const clean = cleanLabels(labels);
    input.value = clean[p - 1];
    void repo.setSetting('priorityLabels', clean);
  }

  function resetLabel(p: Priority) {
    const labels = [...$settings.priorityLabels];
    labels[p - 1] = DEFAULT_PRIORITY_LABELS[p - 1];
    void repo.setSetting('priorityLabels', labels);
  }

  /** Enter in a text field saves it by leaving the field. */
  const blurOnEnter = (e: KeyboardEvent) => {
    if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
  };
</script>

<section aria-labelledby="completed-heading">
  <h2 id="completed-heading">Completed Items</h2>
  <div class="setting-row">
    <span>Move completed items to Completed</span>
    <Segmented
      label="Move completed items to Completed"
      options={MOVE_OPTIONS}
      value={$settings.moveToCompleted}
      onchange={(v) => repo.setSetting('moveToCompleted', v)}
    />
  </div>
  <p class="help">
    Until they move, completed items stay in their list, struck through. Daily moves them at
    midnight. Manually waits for Move Completed Items.
  </p>
  <label class="switch-row">
    <input
      type="checkbox"
      role="switch"
      checked={$settings.sinkCompleted}
      onchange={(e) => repo.setSetting('sinkCompleted', e.currentTarget.checked)}
    />
    <span>Move completed tasks to the bottom of the list</span>
  </label>
  <label class="switch-row">
    <input
      type="checkbox"
      role="switch"
      checked={$settings.showCompletedInToday}
      onchange={(e) => repo.setSetting('showCompletedInToday', e.currentTarget.checked)}
    />
    <span>Show completed tasks in Today</span>
  </label>
  <p class="help">On every device. Hide and Show beside Today's title still change it for now on one device.</p>
  <label class="switch-row">
    <input
      type="checkbox"
      role="switch"
      checked={$settings.sinkChecked}
      onchange={(e) => repo.setSetting('sinkChecked', e.currentTarget.checked)}
    />
    <span>Move checked items to the bottom of the checklist</span>
  </label>
</section>

<section aria-labelledby="unscheduled-heading">
  <h2 id="unscheduled-heading">Unscheduled</h2>
  <div class="setting-row">
    <label for="unscheduled-limit">Tasks shown per project</label>
    <select
      id="unscheduled-limit"
      value={String($settings.unscheduledLimit ?? 'all')}
      onchange={(e) => repo.setSetting('unscheduledLimit', e.currentTarget.value === 'all' ? null : Number(e.currentTarget.value))}
    >
      {#each UNSCHEDULED_LIMITS as n (n ?? 'all')}<option value={String(n ?? 'all')}>{n ?? 'All'}</option>{/each}
    </select>
  </div>
  <p class="help">Projects and areas with more show a Show All button under their tasks.</p>
</section>

<section aria-labelledby="prio-heading">
  <h2 id="prio-heading">Priority Settings</h2>

  <h3>Labels and colours</h3>
  <p class="help">Give each priority your own name and colour. The order P1 (highest) to P5 never changes.</p>
  <ul class="rows">
    {#each PRIORITIES as p (p)}
      {@const label = $settings.priorityLabels[p - 1]}
      <li>
        <PriorityColorPicker {p} />
        <span class="prio prio-{p}">P{p}</span>
        <input
          class="text"
          value={label}
          aria-label="Label for P{p}"
          maxlength="24"
          onchange={(e) => saveLabel(p, e.currentTarget)}
          onkeydown={blurOnEnter}
        />
        {#if label !== DEFAULT_PRIORITY_LABELS[p - 1]}
          <button type="button" class="btn-plain small" onclick={() => resetLabel(p)}>Reset</button>
        {/if}
      </li>
    {/each}
  </ul>

  {#if !samePriorityColors($settings.priorityColors, DEFAULT_PRIORITY_COLORS)}
    <button type="button" class="btn-plain small" onclick={() => repo.setSetting('priorityColors', [...DEFAULT_PRIORITY_COLORS])}>Reset All Colours</button>
  {/if}

  <h3>Automatic priority</h3>
  <label class="switch-row">
    <input
      type="checkbox"
      role="switch"
      checked={$settings.autoP1}
      onchange={(e) => repo.setSetting('autoP1', e.currentTarget.checked)}
    />
    <span>Set P1 automatically for due and overdue tasks in Today</span>
  </label>
  <label class="switch-row">
    <input
      type="checkbox"
      role="switch"
      checked={$settings.defaultP2}
      onchange={(e) => repo.setSetting('defaultP2', e.currentTarget.checked)}
    />
    <span>Set P2 by default for tasks added to Today</span>
  </label>
  <p class="help">
    These rules only fill in a priority you have not chosen yourself. While Set P2 by default is on,
    choosing None for a task in Today gives it P2. Turning a switch off keeps the priorities it already
    set.
  </p>
</section>

<section aria-labelledby="seq-heading">
  <h2 id="seq-heading">Sequential Projects</h2>
  <SequentialTags />
</section>
