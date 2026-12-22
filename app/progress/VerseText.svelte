<script lang="ts">
  import type { Verse } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import SanskritLine from '../reader/SanskritLine.svelte'

  let { verse, view }: { verse: Verse; view: 'pieces' | 'whole' } = $props()

  const shown = $derived(view === 'pieces' ? 'easy' : 'printed')
</script>

<div class="verse" data-testid="verse">
  {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} view={shown} metre="prose" /></div>{/if}
  {#each verse.lines as line, index (index)}
    <SanskritLine {line} view={shown} metre={verse.metre} end={dandaAfter(verse, index)} />
  {/each}
</div>

<style>
  .verse { --line-size: 1.6rem; margin: 1.25rem 0; }
  .speaker { --line-size: 1.25rem; color: var(--muted); }
</style>
