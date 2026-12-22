<script lang="ts">
  import type { Line } from '../../content/types'
  import { scripts } from '../lib/scripts'
  import { settings, showIn } from '../lib/settings.svelte'

  let { line, view }: { line: Line; view: 'easy' | 'printed' } = $props()
  const second = $derived(settings.second)
</script>

<!-- The same line in the learner's second script. It has no marks, so that the first stays the one to read. -->
{#if second !== 'none' && second !== settings.script}
  <p data-script={second} lang={scripts[second].lang}>{showIn(second, line[view])}</p>
{/if}

<style>
  p { max-width: none; margin: -0.2rem 0 0.8rem; color: var(--muted); font-family: var(--script); font-size: calc(1.1rem * var(--scale)); line-height: 1.7; overflow-wrap: break-word; }
</style>
