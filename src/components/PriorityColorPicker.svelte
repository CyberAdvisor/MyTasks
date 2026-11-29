<!--
  Choosing one priority's colour (FR-14.16), in Settings › Priority Settings:
  a swatch button that opens the swatches, titled "P1 colour" (a popover on
  the Mac and iPad, a bottom sheet on phones, as every Popover). The current
  colour is ticked, a line names the default, and Reset puts it back. A
  choice saves at once to the synced setting `priorityColors`; like the
  labels, it isn't an undo step.
-->
<script lang="ts">
  import Popover from './Popover.svelte';
  import Icon from './Icon.svelte';
  import * as repo from '../lib/db/repo';
  import { settings } from '../lib/state/live';
  import { DEFAULT_PRIORITY_COLORS, SWATCHES, swatch, withPriorityColor, type SwatchName } from '../lib/model/priorityColors';
  import type { Priority } from '../lib/model/types';

  let { p }: { p: Priority } = $props();

  let open = $state(false);
  let current = $derived($settings.priorityColors[p - 1]);
  let fallback = $derived(DEFAULT_PRIORITY_COLORS[p - 1]);
  let title = $derived(`P${p} colour`);

  function choose(name: SwatchName) {
    open = false;
    if (name !== current) void repo.setSetting('priorityColors', withPriorityColor($settings.priorityColors, p, name));
  }
</script>

<Popover titled bind:open label={title} align="left">
  {#snippet trigger(toggle, isOpen)}
    <button type="button" class="swatch-button" aria-expanded={isOpen} aria-label="Colour for P{p}: {current}" onclick={toggle}>
      <span class="dot" style:background={swatch(current).bg}></span>
    </button>
  {/snippet}
  <div class="panel">
    <div class="grid" role="group" aria-label="Colours">
      {#each SWATCHES as s (s.name)}
        <button
          type="button"
          class="swatch"
          class:current={s.name === current}
          style:background={s.bg}
          style:color={s.ink}
          aria-label={s.name}
          aria-pressed={s.name === current}
          title={s.name}
          onclick={() => choose(s.name)}
        >
          {#if s.name === current}<Icon name="check" size={16} weight={3} />{/if}
        </button>
      {/each}
    </div>
    <p class="note">{current === fallback ? `${current} (the default)` : `${current} · default ${fallback}`}</p>
    {#if current !== fallback}
      <button type="button" class="btn-plain reset" onclick={() => choose(fallback)}>Reset to {fallback}</button>
    {/if}
  </div>
</Popover>

<style>
  .swatch-button {
    width: 28px;
    height: 28px;
    padding: 4px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
  }
  .dot {
    width: 18px;
    height: 18px;
    border-radius: 5px;
    display: block;
  }
  .panel {
    padding: 4px 2px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(5, 36px);
    gap: 8px;
  }
  .swatch {
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 0;
  }
  .swatch.current {
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--accent);
  }
  .note {
    margin: 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .reset {
    align-self: flex-start;
    font-size: 13px;
    padding: 2px 0;
  }
  /* Phones: 44 px targets in the sheet. */
  @media (max-width: 767px) {
    .swatch-button {
      width: 44px;
      height: 44px;
    }
    .dot {
      width: 24px;
      height: 24px;
    }
    .grid {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      justify-items: center;
      gap: 12px;
    }
    .swatch {
      width: 52px;
      height: 52px;
      border-radius: 12px;
    }
  }
</style>
