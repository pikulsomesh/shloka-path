<script lang="ts">
  import ScriptButton from '../lib/ScriptButton.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import type { Rating, WordKey } from './format'
  import { progress } from './progress.svelte'
  import Rate from './Rate.svelte'
  import Unreviewed from './Unreviewed.svelte'
  import { findWord, titleOf } from './verses'

  let reviewed = $state(0)
  const due = $derived(progress.due)
  const now = $derived(due[0] ? findWord(due[0]) : undefined)

  async function rate(word: WordKey, rating: Rating) {
    await progress.record({ kind: 'review', word, rating })
    reviewed += 1
  }
</script>

<p class="back"><a href="#/practise">Practise</a></p>
<div class="head"><h1>Review</h1><ScriptButton /></div>

{#if now}
  <p class="muted" role="status">{due.length === 1 ? '1 word left today' : `${due.length} words left today`}</p>
  <div class="word" data-testid="review-word"><SanskritLine line={now.text} view="easy" metre={now.verse.metre} only={now.at} /></div>
  {#if now.easy.includes('-')}<Unreviewed verse={now.verse} />{/if}
  <p class="muted">Say it aloud in pieces, then whole, then in its line.</p>
  <div class="line"><SanskritLine line={now.text} view="printed" metre={now.verse.metre} point={now.at} /></div>
  <p><a class="go" href="#/practise/{now.verse.id}">{titleOf(now.verse)}</a></p>
  {#key now.key}<Rate save={(rating) => rate(now.key, rating)} />{/key}
{:else}
  <p role="status">{reviewed > 0 ? 'That is every word due today.' : 'No words are due today.'}</p>
  <p>Words you mark as difficult come back after 1, 3, 7, 14 and 30 days.</p>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .muted { color: var(--muted); }
  .word { --line-size: 2.1rem; margin: 1.25rem 0 0.75rem; }
  .line { --line-size: 1.2rem; margin: 1.25rem 0; }
</style>
