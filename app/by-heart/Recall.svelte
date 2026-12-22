<script lang="ts">
  import '../progress/buttons.css'
  import { untrack, type Snippet } from 'svelte'
  import type { Verse } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { settings } from '../lib/settings.svelte'
  import type { Rating, WordKey } from '../progress/format'
  import { wordsOf } from '../progress/path'
  import Rate from '../progress/Rate.svelte'
  import Unreviewed from '../progress/Unreviewed.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { hiddenIn, roundsFor } from './ladder'

  /** Hides a verse a few words at a time, then asks how saying it from memory went. */
  let { verse, whole = false, whileWhole, save }: {
    verse: Verse
    /** Starts with every word hidden, for a verse that has been said before. */
    whole?: boolean
    /** Shown under the buttons while no word is hidden, such as a player. */
    whileWhole?: Snippet
    /** After a missed try the exercise goes on by itself. Otherwise the page takes over. */
    save: (rating: Rating, words: WordKey[]) => Promise<void>
  } = $props()

  const words = $derived(wordsOf(verse))
  const counts = $derived(words.map((line) => line.length))
  const total = $derived(words.flat().length)
  const last = $derived(roundsFor(total))
  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')

  let round = $state(untrack(() => (whole ? last : 0)))
  let comparing = $state(false)
  let hints = $state(false)
  /** Words the learner has tapped in this round: once for the first syllable, twice for the whole word. */
  let tapped = $state<Record<WordKey, 'start' | 'shown'>>({})
  let missed = $state(false)
  let shownVerse = $state<HTMLElement>()

  const hidden = $derived.by(() => {
    const lines = verse.lines.map(() => new Map<number, 'word' | 'start'>())
    if (comparing) return lines
    for (const { line, at } of hiddenIn(counts, round)) {
      const tap = tapped[words[line]![at]!.key]
      if (tap !== 'shown') lines[line]!.set(at, hints || tap === 'start' ? 'start' : 'word')
    }
    return lines
  })
  const hiddenCount = $derived(hiddenIn(counts, round).length)

  function go(to: number) {
    round = to
    comparing = false
    tapped = {}
    missed = false
  }

  /** The button that was pressed is gone, so the keyboard carries on from the verse. */
  const toVerse = () => shownVerse?.focus({ preventScroll: true })

  function reveal(line: number, at: number) {
    const { key } = words[line]![at]!
    if (hidden[line]!.get(at) === 'word') {
      tapped[key] = 'start'
      return
    }
    tapped[key] = 'shown'
    toVerse()
  }

  function showLine(line: number) {
    for (const { key } of words[line]!) tapped[key] = 'shown'
    toVerse()
  }

  function compare() {
    comparing = true
    toVerse()
  }

  async function rate(rating: Rating, hard: WordKey[]) {
    await save(rating, hard)
    if (rating !== 'missed') return
    go(Math.max(0, last - 1))
    missed = true
    toVerse()
  }
</script>

<p class="message" role="status">
  {#if missed}Here are a few of the words again. Take it as slowly as you like.
  {:else if comparing}Compare it with what you said.
  {:else if round === 0}Say the verse aloud a few times. Then start hiding words.
  {:else}{round === last ? 'Every word is hidden.' : `${hiddenCount} of ${total} words hidden.`} Say the whole verse aloud.{/if}
</p>

<div class="verse" data-testid="by-heart" tabindex="-1" bind:this={shownVerse}>
  {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} {view} metre="prose" /></div>{/if}
  {#each verse.lines as line, i (i)}
    <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} hidden={hidden[i]} onreveal={(at) => reveal(i, at)} />
    {#if hidden[i]!.size > 0}
      <button type="button" class="show" onclick={() => showLine(i)}>Show line {i + 1}</button>
    {/if}
  {/each}
</div>

{#if !comparing}
  <div class="row">
    {#if round < last}
      <button type="button" class="progress-button main" onclick={() => go(round + 1)}>{round === 0 ? 'Hide some words' : 'Hide more words'}</button>
    {:else}
      <button type="button" class="progress-button main" onclick={compare}>I have said it</button>
    {/if}
    {#if round > 0}
      <button type="button" class="progress-button" aria-pressed={hints} onclick={() => (hints = !hints)}>First syllables</button>
      <button type="button" class="progress-button" onclick={() => go(round - 1)}>Hide fewer</button>
    {/if}
  </div>
  {#if round > 0}
    <p class="note">Tap a blank for its first syllable, and again for the word.</p>
  {:else}{@render whileWhole?.()}{/if}
{:else}
  <Rate words={words.flat()} save={rate} />
{/if}
{#if view === 'easy'}<Unreviewed {verse} />{/if}

<style>
  .message { min-height: 3.1em; margin: 0.75rem 0 0; }
  .verse { --line-size: 1.6rem; margin: 0.75rem 0 1.25rem; }
  .verse:focus { outline: none; }
  .speaker { --line-size: 1.25rem; color: var(--muted); }
  .show { min-height: 2.75rem; margin: -0.35rem 0 0.35rem; padding: 0; border: 0; background: none; color: var(--accent); text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 0.75rem; }
  .note { margin: 0; color: var(--muted); }
</style>
