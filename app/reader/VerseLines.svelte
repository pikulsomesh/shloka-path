<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import SanskritLine from './SanskritLine.svelte'
  import SecondLine from './SecondLine.svelte'
  import { viewsOf, type VerseChoice } from './views'

  interface Props {
    verse: Verse
    view: VerseChoice
    /** Makes each word a button. */
    onpick?: (line: number, words: Word[]) => void
    /** Off where the reader's second script is not shown. */
    second?: boolean
  }
  let { verse, view, onpick, second = true }: Props = $props()

  const views = $derived(viewsOf(view, verse.lines))
</script>

<!-- The lines of a verse. With both ways of writing it, the whole verse as printed comes first. -->
{#each views as each, v (each)}
  <div class={{ again: v > 0 }}>
    {#each verse.lines as line, i (i)}
      <SanskritLine {line} view={each} metre={verse.metre} end={dandaAfter(verse, i)} onpick={onpick && ((words) => onpick(i, words))} />
      {#if second && v === views.length - 1}<SecondLine {line} view={each} />{/if}
    {/each}
  </div>
{/each}

<style>
  .again { margin-top: 0.9rem; padding-top: 0.9rem; border-top: 1px dashed var(--line); }
</style>
