<script lang="ts">
  import type { Verse } from '../../content/types'
  import { wordsHere } from '../lib/late-words'
  import { settings, show } from '../lib/settings.svelte'
  import { nameOf } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { piecesOf, sourceOf, verseSource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'

  let { verse }: { verse: Verse } = $props()

  const words = $derived(
    verse.lines.flatMap((line) =>
      line.words.flatMap((word) => {
        const meaning = nameOf(word)?.meaning ?? word.meaning
        return meaning ? [{ word, meaning }] : []
      }),
    ),
  )
</script>

{#if verse.meaning}<p><Meaning source={verseSource(verse)} english={verse.meaning} /></p>{/if}
{#if words.length}
  <dl data-script={settings.script}>
    {#each words as { word, meaning }, i (i)}
      <div>
        <dt lang="sa">{show(word.form)}</dt>
        <dd><Meaning source={sourceOf(word)} english={meaning} /></dd>
      </div>
    {/each}
  </dl>
{:else if !verse.meaning && wordsHere()}
  <p>This verse has no meaning in the app yet.</p>
{/if}
<TranslationNote of={piecesOf(verse)} />

<style>
  p { margin: 0.75rem 0; }
  dl { margin: 0.5rem 0 0; }
  div { padding: 0.5rem 0; border-top: 1px solid var(--line); }
  dt { font: calc(1.15rem * var(--scale))/1.4 var(--verse); }
  [data-script='devanagari'] dt { font-family: var(--deva); }
  dd { margin: 0; color: var(--muted); }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: portrait) {
    dl { columns: 2; column-gap: 2rem; }
    dl div { break-inside: avoid; }
  }
</style>
