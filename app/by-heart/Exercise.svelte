<script lang="ts">
  import { untrack } from 'svelte'
  import type { Verse } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { sharedPlayer } from '../player/player.svelte'
  import { recordedVerse } from '../player/source'
  import VersePlayer from '../player/VersePlayer.svelte'
  import type { Rating, WordKey } from '../progress/format'
  import { wordsOf } from '../progress/path'
  import { progress } from '../progress/progress.svelte'
  import Rate from '../progress/Rate.svelte'
  import Unreviewed from '../progress/Unreviewed.svelte'
  import { levelOf, titleOf } from '../progress/verses'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { hiddenIn, roundsFor } from './ladder'
  import { nextToLearn, toSayAgain } from './next'

  let { verse }: { verse: Verse } = $props()

  const words = $derived(wordsOf(verse))
  const counts = $derived(words.map((line) => line.length))
  const total = $derived(words.flat().length)
  const last = $derived(roundsFor(total))
  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')

  // A verse that has come back starts with everything hidden. One tap shows more of it.
  let round = $state(untrack(() => (progress.dueVerses.includes(verse.id) ? last : 0)))
  let stage = $state<'hiding' | 'comparing' | 'saved'>('hiding')
  let hints = $state(false)
  /** Words the learner has tapped in this round: once for the first syllable, twice for the whole word. */
  let tapped = $state<Record<WordKey, 'start' | 'shown'>>({})
  let message = $state('')
  let shownVerse = $state<HTMLElement>()

  const hidden = $derived.by(() => {
    const lines = verse.lines.map(() => new Map<number, 'word' | 'start'>())
    if (stage !== 'hiding') return lines
    for (const { line, at } of hiddenIn(counts, round)) {
      const tap = tapped[words[line]![at]!.key]
      if (tap !== 'shown') lines[line]!.set(at, hints || tap === 'start' ? 'start' : 'word')
    }
    return lines
  })
  const hiddenCount = $derived(hiddenIn(counts, round).length)
  const again = $derived(toSayAgain(progress.dueVerses).find((each) => each !== verse))
  const next = $derived(again ?? nextToLearn(progress.done, verse))

  // Reciting is for the learner's own voice, so the recording stops once words are hidden.
  $effect(() => {
    if (round > 0) return
    return () => {
      const player = sharedPlayer()
      if (player.item?.verse.id === verse.id) player.stop()
    }
  })

  function go(to: number) {
    round = to
    stage = 'hiding'
    tapped = {}
    message = ''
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
    stage = 'comparing'
    toVerse()
  }

  async function rate(rating: Rating, hard: WordKey[]) {
    await progress.record({ kind: 'step', verse: verse.id, step: 'memory', rating, ...(hard.length > 0 && { words: hard }) })
    if (rating === 'missed') {
      go(Math.max(0, last - 1))
      message = 'Here are a few of the words again. Take it as slowly as you like.'
    } else stage = 'saved'
    toVerse()
  }
</script>

<p class="back"><a href="#/by-heart">Learn by heart</a></p>
<div class="head"><h1>{titleOf(verse)}</h1><ScriptButton /></div>
{#if !verse.number || levelOf(verse)?.number}<p class="level">{levelOf(verse)?.title}</p>{/if}

<p class="message" role="status">
  {#if message}{message}
  {:else if stage === 'comparing'}Compare it with what you said.
  {:else if stage === 'saved'}Saved. This verse comes back on the Learn by heart page when it is time to say it again.
  {:else if round === 0}Say the verse aloud a few times. Then start hiding words.
  {:else}{round === last ? 'Every word is hidden.' : `${hiddenCount} of ${total} words hidden.`} Say the whole verse aloud.{/if}
</p>

<div class="verse" data-testid="by-heart" tabindex="-1" bind:this={shownVerse}>
  {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} {view} metre="prose" /></div>{/if}
  {#each verse.lines as line, i (i)}
    <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} hidden={hidden[i]} onreveal={(at) => reveal(i, at)} />
    {#if hidden[i]!.size > 0}
      <button type="button" class="show" aria-label="Show line {i + 1}" onclick={() => showLine(i)}>Show this line</button>
    {/if}
  {/each}
</div>

{#if stage === 'hiding'}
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
  {:else if recordedVerse(verse.id)}
    <div class="player"><VersePlayer verse={verse.id} /></div>
  {/if}
{:else if stage === 'comparing'}
  <Rate words={words.flat()} save={rate} />
{:else}
  <div class="row">
    {#if next}<a class="progress-button main" href="#/by-heart/{next.id}">{again ? 'Say again' : 'Next'}: {titleOf(next)}</a>{/if}
    <button type="button" class="progress-button" onclick={() => go(last)}>Say it once more</button>
  </div>
{/if}
{#if view === 'easy'}<Unreviewed {verse} />{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .level, .note { margin: 0; color: var(--muted); }
  .message { min-height: 3.1em; margin: 0.75rem 0 0; }
  .verse { --line-size: 1.6rem; margin: 0.75rem 0 1.25rem; }
  .verse:focus { outline: none; }
  .speaker { --line-size: 1.25rem; color: var(--muted); }
  .show { min-height: 2.75rem; margin: -0.35rem 0 0.35rem; padding: 0; border: 0; background: none; color: var(--accent); text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 0.75rem; }
  .player { margin: 1.25rem 0; }
</style>
