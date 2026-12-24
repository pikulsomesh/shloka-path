<script lang="ts">
  import { t } from '../lib/labels'
  import { saved } from '../saved/saved.svelte'
  import type { Book } from './catalog'

  /** With "worded", a button that says what it does. Otherwise a heart alone. */
  let { book, worded = false }: { book: Book; worded?: boolean } = $props()
  const on = $derived(!!saved.all[book.id]?.favourite)
</script>

<button type="button" class={{ chip: worded }} aria-pressed={on} aria-label={worded ? undefined : t`Favourite, ${book.title}`} onclick={() => saved.setFavourite(book.id, !on)}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" /></svg>
  {#if worded}Favourite book{/if}
</button>

<style>
  button { display: grid; place-items: center; min-width: 2.75rem; height: 2.75rem; padding: 0; border: 0; background: none; color: var(--muted); cursor: pointer; }
  .chip { display: inline-flex; gap: 0.5rem; padding: 0 1rem; border: 1px solid var(--line); background: var(--raised); color: var(--accent); }
  button[aria-pressed='true'] { color: var(--accent); }
  .chip[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-wash); }
  svg { width: 1.4rem; height: 1.4rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linejoin: round; }
  button[aria-pressed='true'] svg { fill: currentColor; }
  @media (hover: hover) { button:hover { color: var(--accent); } }
</style>
