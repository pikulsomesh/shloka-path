<script lang="ts">
  import type { Verse } from '../../content/types'
  import { findVerse, verseTitle } from '../lib/text'
  import { saved } from './saved.svelte'
  import { t } from '../lib/labels'

  /** In Read, one heart beside each verse. The verse's own page has the full row of buttons instead. */
  let { verse, page = false }: { verse: Verse; page?: boolean } = $props()

  const on = $derived(!!saved.all[verse.id]?.favourite)
  const section = $derived(findVerse(verse.id)?.text.sections.find(({ id }) => id === verse.section))
  const title = $derived(section ? verseTitle(verse, section) : t('this verse'))
</script>

{#if !page}
  <button type="button" aria-pressed={on} aria-label="Favourite, {title}" onclick={() => saved.setFavourite(verse.id, !on)}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" /></svg>
  </button>
{/if}

<style>
  /* The margin lets the tap area reach past the title row without making it taller. */
  button { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; margin: -0.75rem -0.6rem -0.75rem 0; padding: 0; border: 0; background: none; color: var(--muted); cursor: pointer; }
  button[aria-pressed='true'] { color: var(--accent); }
  svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linejoin: round; }
  button[aria-pressed='true'] svg { fill: currentColor; }
  @media (hover: hover) {
    button:hover { color: var(--accent); }
  }
</style>
