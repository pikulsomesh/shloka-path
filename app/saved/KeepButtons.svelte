<script lang="ts">
  import { tick } from 'svelte'
  import { saved } from './saved.svelte'

  /** A verse id, or "name/58" for a name. `what` completes the labels, such as "verse". */
  let { id, what }: { id: string; what: 'verse' | 'name' } = $props()

  const kept = $derived(saved.all[id])
  const field = $props.id()
  let writing = $state(false)
  let sharing = $state(false)
  let noteButton: HTMLButtonElement
  let box = $state<HTMLTextAreaElement>()

  async function write() {
    writing = true
    await tick()
    box?.focus()
  }

  async function done() {
    writing = false
    await tick()
    noteButton.focus()
  }
</script>

<div class="keep">
  {#if kept?.note && !writing}<p class="note"><span>Your note</span>{kept.note}</p>{/if}
  {#if writing}
    <div class="editor">
      <label for={field}>Your note on this {what}</label>
      <textarea
        id={field}
        bind:this={box}
        rows="3"
        value={kept?.note ?? ''}
        oninput={(event) => saved.setNote(id, event.currentTarget.value)}
        aria-describedby="{field}-help"
      ></textarea>
      <p id="{field}-help">Saved as you type, only on this device.</p>
    </div>
  {/if}
  <div class="row">
    <button type="button" aria-pressed={!!kept?.favourite} onclick={() => saved.setFavourite(id, !kept?.favourite)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" /></svg>Favourite
    </button>
    <button type="button" bind:this={noteButton} aria-expanded={writing} onclick={() => (writing ? done() : write())}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4L16.5 4.5l3 3L9 18z" /></svg>{writing ? 'Done' : kept?.note ? 'Edit note' : 'Note'}
    </button>
    <button type="button" aria-haspopup="dialog" onclick={() => (sharing = true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7" /></svg>Share
    </button>
  </div>
  {#if !saved.works && (kept || writing)}<p role="alert">This browser did not let the app save, so this lasts only until you close it.</p>{/if}
  {#if sharing}
    {#await import('./ShareSheet.svelte') then { default: ShareSheet }}
      <ShareSheet {id} onclose={() => (sharing = false)} />
    {:catch}
      <p role="alert">Sharing could not be opened. Check your connection, then try again.</p>
    {/await}
  {/if}
</div>

<style>
  .row { display: flex; flex-wrap: wrap; gap: 0 1.25rem; margin-top: 0.25rem; }
  button { display: inline-flex; align-items: center; gap: 0.35rem; min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--muted); font: 0.9rem var(--ui); cursor: pointer; }
  svg { width: 1.15rem; height: 1.15rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  button[aria-pressed='true'] { color: var(--accent); font-weight: 600; }
  button[aria-pressed='true'] svg { fill: currentColor; }
  @media (hover: hover) {
    button:hover { color: var(--accent); }
  }
  .note { margin: 0.6rem 0 0; padding-left: 0.75rem; border-left: 3px solid var(--line); white-space: pre-wrap; overflow-wrap: anywhere; }
  .note span { display: block; color: var(--muted); font-size: 0.85rem; }
  .editor { max-width: 40rem; margin-top: 0.75rem; }
  .editor p { margin: 0.25rem 0 0; color: var(--muted); font-size: 0.9rem; }
  textarea { display: block; width: 100%; margin-top: 0.35rem; padding: 0.6rem 0.75rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: 1rem/1.5 var(--ui); resize: vertical; }
</style>
