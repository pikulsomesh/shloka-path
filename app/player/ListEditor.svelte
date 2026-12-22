<script lang="ts">
  import { describePart, movePart, type PlayList } from './lists'
  import { heardTexts, playerSession } from './session.svelte'
  import { catalog } from './source'
  import { t } from '../lib/labels'

  /** Changes are saved as they are made, so there is nothing to confirm. */
  let { list }: { list: PlayList } = $props()

  const session = playerSession()
  let text = $state(heardTexts()[0]?.id ?? '')
  const verses = $derived(catalog.items.filter((item) => item.verse.text.id === text && item.lines.length > 0).map((item) => item.verse))
  const sections = $derived([...new Map(verses.map((verse) => [verse.sectionId, verse.section]))])
  // Undefined means the first and last verse of the text.
  let from = $state<string>()
  let to = $state<string>()
  let asking = $state(false)

  function chooseText(id: string) {
    text = id
    from = to = undefined
  }

  function add() {
    const first = from ?? verses[0]?.id
    const last = to ?? verses.at(-1)?.id
    if (first && last) session.changeList({ ...list, parts: [...list.parts, { from: first, to: last }] })
  }
</script>

{#snippet options()}
  {#each sections as [id, title] (id)}
    <optgroup label={title}>
      {#each verses.filter((verse) => verse.sectionId === id) as verse (verse.id)}
        <option value={verse.id}>{verse.label}</option>
      {/each}
    </optgroup>
  {/each}
{/snippet}

<section class="card" aria-label="Your list">
  <label class="field">
    <span>Name of the list</span>
    <input
      type="text"
      maxlength="60"
      value={list.name}
      onchange={(event) => session.changeList({ ...list, name: event.currentTarget.value.trim() || list.name })}
    />
  </label>

  {#if list.parts.length}
    <ol>
      {#each list.parts.map((part) => describePart(catalog.items, part)) as name, i (i)}
        <li>
          <span>{name}</span>
          <span class="tools">
            <button type="button" aria-label="Move up: {name}" disabled={i === 0} onclick={() => session.changeList(movePart(list, i, -1))}>↑</button>
            <button type="button" aria-label="Move down: {name}" disabled={i === list.parts.length - 1} onclick={() => session.changeList(movePart(list, i, 1))}>↓</button>
            <button type="button" aria-label="Remove: {name}" onclick={() => session.changeList({ ...list, parts: list.parts.filter((_, at) => at !== i) })}>×</button>
          </span>
        </li>
      {/each}
    </ol>
  {:else}
    <p>This list is empty. Choose some verses and press “Add to the list”.</p>
  {/if}

  <label class="field">
    <span>Add from</span>
    <select value={text} onchange={(event) => chooseText(event.currentTarget.value)}>
      {#each heardTexts() as { id, title } (id)}<option value={id}>{title}</option>{/each}
    </select>
  </label>
  <div class="pair">
    <label class="field">
      <span>First verse</span>
      <select value={from ?? verses[0]?.id} onchange={(event) => (from = event.currentTarget.value)}>{@render options()}</select>
    </label>
    <label class="field">
      <span>Last verse</span>
      <select value={to ?? verses.at(-1)?.id} onchange={(event) => (to = event.currentTarget.value)}>{@render options()}</select>
    </label>
  </div>
  <button type="button" class="outline" onclick={add}>Add to the list</button>

  {#if asking}
    <p class="ask">
      Delete “{list.name}”?
      <button type="button" class="outline" onclick={() => session.removeList(list.id)}>Delete</button>
      <button type="button" class="outline" onclick={() => (asking = false)}>Keep it</button>
    </p>
  {:else}
    <button type="button" class="plain" onclick={() => (asking = true)}>Delete this list</button>
  {/if}
</section>

<style>
  section { display: grid; gap: 1rem; margin: 0; min-width: 0; }
  p { margin: 0; }
  .field { display: grid; gap: 0.35rem; min-width: 0; }
  .field span { color: var(--muted); }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  input, select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 0.6rem;
    border: 1px solid var(--line);
    border-radius: 0.5rem;
    background: var(--raised);
    color: inherit;
    font: inherit;
  }
  ol { margin: 0; padding: 0; list-style: none; }
  li { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.4rem 0; border-top: 1px solid var(--line); }
  .tools { display: flex; flex: none; gap: 0.25rem; }
  .tools button { width: 2.75rem; height: 2.75rem; border: 1px solid var(--line); border-radius: 50%; background: none; font-size: 1.1rem; cursor: pointer; }
  .tools button:disabled { opacity: 0.4; cursor: default; }
  .outline { min-height: 2.75rem; padding: 0 1.25rem; border: 1px solid var(--accent); border-radius: 1.4rem; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
  .plain { min-height: 2.75rem; border: 0; background: none; color: var(--accent); cursor: pointer; justify-self: start; padding: 0; }
  .ask { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
</style>
