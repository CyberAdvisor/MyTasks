<!--
  "Update available | Restart | ×" (NFR-8), with a link under it to the
  website's Changelog page. Looks like the Undo toast.
  Restart saves any edit in progress, then loads the new version; × hides
  the banner until the next start, when the update applies by itself.
-->
<svelte:options runes />

<script lang="ts">
  import Icon from './Icon.svelte';
  import SiteLink from './SiteLink.svelte';
  import { update } from '../lib/pwa/update.svelte';
</script>

<div class="toast" role="status">
  <div class="text">
    <span>Update available</span>
    <SiteLink page="changelog" class="changes">Click here to see what has changed</SiteLink>
  </div>
  <button type="button" class="restart" onclick={() => void update.restart()}>Restart</button>
  <button type="button" class="dismiss" aria-label="Dismiss" onclick={() => (update.dismissed = true)}>
    <Icon name="x" size={14} />
  </button>
</div>

<style>
  /* Same place and look as UndoToast. */
  .toast {
    position: fixed;
    left: 50%;
    bottom: calc(96px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px 8px 10px 16px;
    border-radius: 10px;
    background: var(--toast-bg);
    color: var(--toast-text);
    font-size: 14px;
    box-shadow: var(--shadow-toast);
    z-index: var(--z-toast);
    width: max-content;
    max-width: calc(100vw - 24px);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  /* SiteLink renders the <a>, so its class is styled from here with :global. */
  .text :global(a.changes) {
    color: var(--toast-link);
    font-size: 13px;
    text-decoration: underline;
  }
  button {
    border: 0;
    background: none;
  }
  .restart {
    color: var(--toast-link);
    font-weight: 600;
    padding: 4px 6px;
  }
  .dismiss {
    display: flex;
    color: var(--toast-text);
    opacity: 0.7;
    padding: 4px;
  }
</style>
