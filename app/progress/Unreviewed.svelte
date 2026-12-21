<script lang="ts">
  import type { Verse } from '../../content/types'

  let { verse }: { verse: Verse } = $props()
</script>

{#if verse.review.breaks === 'unreviewed'}<p><span>Unreviewed</span> These word breaks have not been checked by a person yet.</p>{/if}

<style>
  p { margin: 0.75rem 0; font-size: 0.9rem; color: var(--muted); }
  span { margin-right: 0.35rem; font-size: 0.8rem; color: var(--accent); background: var(--accent-wash); padding: 0.1rem 0.5rem; border-radius: 1rem; }
</style>
