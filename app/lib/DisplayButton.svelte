<script lang="ts">
  import type { Snippet } from 'svelte'
  import DisplayOptions from './DisplayOptions.svelte'
  import { gear } from './icons'

  /** The gear on a reading page. The same choices as in Settings open over the page, below the nearest positioned block. */
  interface Props {
    /** Choices of this page alone, before the others. */
    page?: Snippet
    /** Off for a book in another language, where the choices about Sanskrit spelling change nothing. */
    sanskrit?: boolean
    /** Offers how verses are written, on a page that does not show that choice itself. */
    view?: boolean
  }
  let { page, sanskrit = true, view = false }: Props = $props()
  let open = $state(false)
  let button: HTMLButtonElement
  let panel: HTMLElement
  const id = $props.id()

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return
    event.preventDefault() // So that it closes nothing else.
    open = false
    button.focus()
  }

  /** A tap anywhere else closes it. */
  function onpointerdown({ target }: PointerEvent) {
    if (open && target instanceof Node && !panel.contains(target) && !button.contains(target)) open = false
  }
</script>

<svelte:window {onkeydown} {onpointerdown} />

<button bind:this={button} type="button" aria-label="Reading settings" title="Reading settings" aria-expanded={open} aria-controls={id} onclick={() => (open = !open)}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={gear} /></svg>
</button>
<div {id} bind:this={panel} class="card panel" hidden={!open}><DisplayOptions {sanskrit} {view} {page} /></div>

<style>
  button { display: inline-grid; flex: none; place-items: center; min-width: 2.75rem; height: 2.75rem; padding: 0; border: 0; background: none; color: var(--accent); cursor: pointer; }
  svg { width: 1.4rem; height: 1.4rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  /* Below the gear at the right, and as wide as its three groups need. On a phone it takes the whole width. */
  .panel { position: absolute; z-index: 2; inset: 100% 0 auto auto; box-sizing: border-box; width: min(100%, 68rem); max-height: calc(100dvh - 9rem); margin: 0; padding: 0.25rem 1.5rem; overflow: auto; text-align: start; color: var(--ink); box-shadow: 0 0.75rem 2rem rgb(24 14 8 / 0.25); }
  @media (max-width: 40rem) {
    .panel { padding-inline: 1.25rem; }
  }
</style>
