<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import type { Rating, WordKey } from './format'
  import Pieces from './Pieces.svelte'
  import { progress } from './progress.svelte'
  import Rate from './Rate.svelte'
  import Unreviewed from './Unreviewed.svelte'
  import VerseText from './VerseText.svelte'
  import { findWord, titleOf } from './verses'

  let reviewed = $state(0)
  const due = $derived(progress.due)
  const now = $derived(due[0] ? findWord(due[0]) : undefined)

  async function rate(word: WordKey, rating: Rating) {
    await progress.record({ kind: 'review', word, rating })
    reviewed += 1
  }
</script>

<p class="back"><a href="#/practise">All levels</a></p>
<h1>Review</h1>

{#if now}
  <p class="muted" role="status">{due.length === 1 ? '1 word left today' : `${due.length} words left today`}</p>
  <p class={{ word: true, deva: settings.script === 'devanagari' }} lang="sa" data-testid="review-word"><Pieces easy={now.easy} /></p>
  {#if now.easy.includes('-')}<Unreviewed verse={now.verse} />{/if}
  <p class="muted">Say it aloud in pieces, then whole, then in its line.</p>
  <VerseText verse={now.verse} view="whole" only={now.line} mark={now.key} />
  <p><a href="#/practise/{now.verse.id}">{titleOf(now.verse)}</a></p>
  {#key now.key}<Rate save={(rating) => rate(now.key, rating)} />{/key}
{:else}
  <p role="status">{reviewed > 0 ? 'That is every word due today.' : 'No words are due today.'}</p>
  <p>Words you mark as difficult come back after 1, 3, 7, 14 and 30 days.</p>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .muted { color: var(--muted); }
  .word { font: calc(2.1rem * var(--scale)) / 1.5 var(--verse); margin: 1.25rem 0 0.75rem; max-width: none; overflow-wrap: anywhere; }
  .deva { font-family: var(--deva); line-height: 1.8; }
</style>
