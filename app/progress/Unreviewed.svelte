<script lang="ts">
  import type { Verse } from '../../content/types'

  let { verse }: { verse: Verse } = $props()
</script>

{#if verse.review.breaks === 'unreviewed'}<p>Word breaks unreviewed</p>{/if}

<style>
  p { width: fit-content; margin: 0.75rem 0; padding: 0.1rem 0.6rem; font-size: 0.85rem; color: var(--mark); background: var(--mark-wash); border-radius: 1rem; }
</style>
