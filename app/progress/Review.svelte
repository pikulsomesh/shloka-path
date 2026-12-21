<script lang="ts">
  import type { Rating, WordKey } from './format'
  import { verseOf, wordsOf } from './path'
  import { progress } from './progress.svelte'
  import Rate from './Rate.svelte'
  import { show } from './show.svelte'
  import VerseText from './VerseText.svelte'
  import { dueIn, type LessonVerse } from './verses'

  let { verses }: { verses: LessonVerse[] } = $props()

  const due = $derived(dueIn(verses, progress.due))
  let reviewed = $state(0)

  const now = $derived.by(() => {
    const key = due[0]
    const verse = key && verses.find((each) => each.id === verseOf(key))
    if (!key || !verse) return
    const line = wordsOf(verse).findIndex((words) => words.some((word) => word.key === key))
    const word = wordsOf(verse)[line]!.find((each) => each.key === key)!
    return { key, verse, line, word }
  })

  async function rate(key: WordKey, rating: Rating) {
    await progress.record({ kind: 'review', word: key, rating })
    reviewed += 1
  }
</script>

<p class="back"><a href="#/practise">All levels</a></p>
<h1>Review</h1>

{#if now}
  <p class="count" role="status">{due.length === 1 ? '1 word left today' : `${due.length} words left today`}</p>
  <p class={['word', show.script === 'devanagari' && 'deva']} lang={show.lang} data-testid="review-word">
    {#each now.word.easy.split('-') as piece, at (at)}{#if at > 0}<i>-</i><wbr />{/if}{show.text(piece)}{/each}
  </p>
  {#if !now.verse.breaksApproved && now.word.easy.includes('-')}<p class="label">Word breaks unreviewed</p>{/if}
  <p class="advice">Say the word aloud in pieces, then whole, then in its line.</p>
  <VerseText verse={now.verse} view="whole" only={now.line} mark={now.key} />
  <p class="from"><a href="#/practise/{now.verse.id}">{now.verse.title}</a></p>
  {#key now.key}<Rate save={(rating) => rate(now.key, rating)} />{/key}
{:else}
  <p role="status">{reviewed > 0 ? 'That is every word due today.' : 'No words are due today.'}</p>
  <p>Words you mark as difficult come back after 1, 3, 7, 14 and 30 days.</p>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .count, .advice { color: var(--muted); }
  .word { font: 2.1rem/1.5 var(--verse); margin: 1.25rem 0 0.75rem; max-width: none; overflow-wrap: anywhere; }
  .word i { font-style: normal; color: var(--mark); padding: 0 0.1em; }
  .deva { font-family: var(--deva); }
  .label { display: inline-block; margin: 0; padding: 0.1rem 0.6rem; font-size: 0.85rem; background: var(--mark-wash); color: var(--mark); border-radius: 0.3rem; }
</style>
