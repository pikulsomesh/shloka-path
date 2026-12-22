<script lang="ts">
  import type { Snippet } from 'svelte'
  import DisplayOptions from './DisplayOptions.svelte'

  /** The "Aa" button. Its choices open over the page, below the nearest positioned block. */
  interface Props {
    /** Choices of this page alone, above the others. */
    children?: Snippet
    /** Off for a book in another language, where the choices about Sanskrit spelling change nothing. */
    sanskrit?: boolean
  }
  let { children, sanskrit = true }: Props = $props()
  let open = $state(false)
  let button: HTMLButtonElement
  const id = $props.id()

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return
    event.preventDefault() // So that it closes nothing else.
    open = false
    button.focus()
  }
</script>

<svelte:window {onkeydown} />

<button bind:this={button} type="button" aria-expanded={open} aria-controls={id} onclick={() => (open = !open)}>
  <span aria-hidden="true">Aa</span><span class="hidden">Display</span>
</button>
<div {id} class="card" hidden={!open}>{@render children?.()}<DisplayOptions {sanskrit} /></div>

<style>
  button { flex: none; min-width: 2.25rem; padding: 0; border: 0; background: none; color: var(--accent); font: 700 1.2rem/2.75rem var(--verse); text-align: end; cursor: pointer; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  div { position: absolute; z-index: 2; inset: 100% 0 auto; max-height: 65vh; margin: 0; padding: 0.25rem 1.25rem; overflow: auto; box-shadow: 0 0.75rem 2rem rgb(24 14 8 / 0.25); }
</style>
