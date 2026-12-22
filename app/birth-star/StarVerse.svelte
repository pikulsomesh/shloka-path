<script lang="ts">
  import { dandaAfter } from '../lib/metre'
  import { findVerse } from '../lib/text'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { verseFor } from './stars'

  /** 0 to 107 */
  let { quarter }: { quarter: number } = $props()
  const verse = $derived(findVerse(verseFor(quarter))!.verse)
</script>

<div class="verse">
  {#each verse.lines as line, i (i)}
    <SanskritLine {line} view="easy" metre={verse.metre} end={dandaAfter(verse, i)} />
  {/each}
</div>
<p><a href="#/verse/{verse.id}">{verse.number ? `Open verse ${verse.number}` : 'Open the vanamālī verse'}</a></p>

<style>
  .verse { margin: 0.75rem 0 0; }
  a { line-height: 2.75rem; }
</style>
