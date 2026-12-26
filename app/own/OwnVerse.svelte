<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Verse, Word } from '../../content/types'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import VerseLines from '../reader/VerseLines.svelte'
  import { oneView, type VerseChoice } from '../reader/views'
  import type { MetreCheck } from './read-verse'

  interface Props {
    verse: Verse
    metre: MetreCheck
    view: VerseChoice
    title: string
    onpick: (words: Word[]) => void
    /** Below the Sanskrit. */
    children: Snippet
  }
  let { verse, metre, view, title, onpick, children }: Props = $props()
</script>

<article>
  {#if title}<h2>{title}</h2>{/if}
  {#if verse.speaker}<SanskritLine line={verse.speaker} view={oneView(view)} metre="prose" {onpick} />{/if}
  <VerseLines {verse} {view} second={false} onpick={(_, words) => onpick(words)} />
  {@render children()}
  {#if !metre.name}
    <p class="metre">Metre: not recognised. It may be prose, a rare metre, or a verse with a letter missing.</p>
  {:else if metre.issues.length}
    <p class="metre">Metre: {metre.sure ? '' : 'perhaps '}{metre.name}, with something to check. It may be a slip in the text, or the poet’s own choice.</p>
    <ul class="metre">
      {#each metre.issues as issue, i (i)}<li>{issue}</li>{/each}
    </ul>
  {:else}
    <p class="metre">Metre: {metre.name}. Every line fits.</p>
  {/if}
</article>

<style>
  article { padding: 1.25rem 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  h2 { margin: 0 0 0.35rem; font: 400 0.9rem var(--ui); color: var(--muted); }
  .metre { color: var(--muted); }
  ul { margin: 0.35rem 0; padding-left: 1.2rem; max-width: 40rem; }
</style>
