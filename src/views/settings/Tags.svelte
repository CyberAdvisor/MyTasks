<!--
  Settings › Tags and contexts (FR-25.1): Tags (create, rename, reorder, nest,
  give shortcuts and delete; TagList, FR-6.1, FR-6.1b, FR-6.4) and Contexts
  (FR-18.2), each delete confirmed first.
-->
<script lang="ts">
  import ChoiceDialog from '../../components/ChoiceDialog.svelte';
  import NamedList from '../../components/NamedList.svelte';
  import TagList from '../../components/TagList.svelte';
  import { snapshot } from '../../lib/state/live';
  import { bySortKey } from '../../lib/model/order';
  import { descendantIds } from '../../lib/model/tags';
  import * as repo from '../../lib/db/repo';
  import type { ID } from '../../lib/model/types';

  let contexts = $derived(bySortKey($snapshot.contexts));
  /** The tag or context waiting for delete confirmation. */
  let deleting = $state<{ kind: 'tag' | 'context'; id: ID; title: string } | null>(null);

  /** What deleting a tag also does: its nested tags go too (FR-6.1b). */
  function deleteTagMessage(id: ID): string {
    const nested = descendantIds(id, $snapshot.tags).size - 1;
    const also = nested === 1 ? ' The tag nested under it is deleted too.' : nested > 1 ? ` The ${nested} tags nested under it are deleted too.` : '';
    return `It will be removed from every task, project and area. The items themselves stay.${also}`;
  }

  function onDeleteChoice(v: string | null) {
    const item = deleting;
    deleting = null;
    if (v !== 'delete' || !item) return;
    void (item.kind === 'tag' ? repo.deleteTag(item.id) : repo.deleteContext(item.id));
  }
</script>

<section aria-labelledby="tags-heading">
  <h2 id="tags-heading">Tags</h2>
  <p class="help">Drag a tag onto another, or use its ⋯ button, to nest it there. Click a tag’s box and press a key to give it a shortcut.</p>
  <TagList ondelete={(t) => (deleting = { kind: 'tag', id: t.id, title: t.title })} />
</section>

<section aria-labelledby="contexts-heading">
  <h2 id="contexts-heading">Contexts</h2>
  <p class="help">Where or how a task can be done, such as Home, Office or Phone. A task has one context or none.</p>
  <NamedList
    items={contexts}
    icon="context"
    noun="Context"
    onrename={repo.renameContext}
    onmove={repo.moveContext}
    ondelete={(c) => (deleting = { kind: 'context', ...c })}
    onadd={repo.createContext}
  />
</section>

{#if deleting?.kind === 'tag'}
  <ChoiceDialog
    title={`Delete the tag “${deleting.title}”?`}
    message={deleteTagMessage(deleting.id)}
    choices={[{ label: descendantIds(deleting.id, $snapshot.tags).size > 1 ? 'Delete Tags' : 'Delete Tag', value: 'delete', danger: true }]}
    onchoose={onDeleteChoice}
  />
{:else if deleting}
  <ChoiceDialog
    title={`Delete the context “${deleting.title}”?`}
    message="It will be cleared from every task and saved search that uses it. The tasks themselves stay."
    choices={[{ label: 'Delete Context', value: 'delete', danger: true }]}
    onchoose={onDeleteChoice}
  />
{/if}
