<script lang="ts">
  import { untrack } from 'svelte'
  import Recall from '../by-heart/Recall.svelte'
  import CheckLink from '../chant-check/CheckLink.svelte'
  import type { Verse } from '../../content/types'
  import { sharedPlayer } from '../player/player.svelte'
  import { recordedVerse } from '../player/source'
  import VersePlayer from '../player/VersePlayer.svelte'
  import { steps, type Rating, type Step, type WordKey } from './format'
  import { nextStep, wordsOf } from './path'
  import { progress } from './progress.svelte'
  import Rate from './Rate.svelte'
  import VerseText from './VerseText.svelte'
  import { canCheck, levelOf, titleOf, verseAfter } from './verses'
  import { t } from '../lib/labels'

  let { verse }: { verse: Verse } = $props()

  // labels
  const names: Record<Step, string> = {
    hear: 'Hear it', pieces: 'In pieces', line: 'Whole lines', memory: 'From memory',
  }
  const recorded = $derived(recordedVerse(verse.id)?.lines.length ?? 0)
  const hearing = $derived.by(() => {
    if (recorded === 0) return t('There is no recording of this verse yet. Read it slowly to yourself, a piece at a time.')
    if (recorded < verse.lines.length) return t('Only part of this verse has a recording. Listen to that part, and read the rest slowly.')
    return t('Listen and follow the pieces with your eyes. Hear it as often as you like.')
  })
  // labels
  const advice: Record<'pieces' | 'line', string> = {
    pieces: 'Say it aloud, pausing at each hyphen. Then join the pieces.',
    line: 'Say each line aloud in one breath, without pausing inside words.',
  }

  let step = $state<Step | 'done'>(untrack(() => nextStep(progress.done, verse.id) ?? 'done'))
  let message = $state('')
  let failed = $state(false)

  const finished = $derived(progress.done.get(verse.id))
  const next = $derived(verseAfter(verse))
  const words = $derived(wordsOf(verse).flat())

  // The other steps are for the learner's own voice.
  $effect(() => {
    if (step !== 'hear') return
    return () => {
      const player = sharedPlayer()
      if (player.item?.verse.id === verse.id) player.stop()
    }
  })

  function open(to: Step) {
    message = ''
    step = to
  }

  async function heard() {
    failed = false
    try {
      await progress.record({ kind: 'step', verse: verse.id, step: 'hear' })
      step = 'pieces'
    } catch {
      failed = true
    }
  }

  async function rate(rating: Rating, hard: WordKey[]) {
    if (step === 'done' || step === 'hear') return
    await progress.record({ kind: 'step', verse: verse.id, step, rating, ...(hard.length > 0 && { words: hard }) })
    if (rating === 'missed') {
      // The exercise for the last step says what to do next by itself.
      if (step !== 'memory') message = t('Try this step once more, as slowly as you like.')
      return
    }
    // Only the last step leads back to one that was skipped, so only there does the learner need to be told.
    const skipped = step === 'memory' && nextStep(progress.done, verse.id)
    message = skipped ? t`Saved. “${t(names[skipped])}” is still to do.` : ''
    step = steps[steps.indexOf(step) + 1] ?? nextStep(progress.done, verse.id) ?? 'done'
  }
</script>

<p class="back"><a href="#/practise/text/{levelOf(verse)?.textId}">All levels</a></p>
<h1>{titleOf(verse)}</h1>
{#if !verse.number || levelOf(verse)?.number}<p class="level">{levelOf(verse)?.title}</p>{/if}

<ol class="steps">
  {#each steps as name, index (name)}
    <li>
      <button type="button" aria-current={step === name ? 'step' : undefined} onclick={() => open(name)}>
        <span aria-hidden="true">{finished?.has(name) ? '✓' : index + 1}</span>
        {t(names[name])}{#if finished?.has(name)}<span class="hidden">, done</span>{/if}
      </button>
    </li>
  {/each}
</ol>

<p class="message" role="status">{message}</p>

{#if step === 'done'}
  <VerseText {verse} view="whole" />
  <p>You have finished this verse. Open any step above to practise it again.</p>
  {#if next}<p><a class="progress-button main" href="#/practise/{next.id}">Next: {titleOf(next)}</a></p>{/if}
  {#if canCheck(verse)}<CheckLink verse={verse.id} />{/if}
{:else if step === 'memory'}
  <Recall {verse} whole={finished?.has('memory')} save={rate} />
  {#if canCheck(verse)}<CheckLink verse={verse.id} />{/if}
{:else}
  <div class="work">
    <p class="advice">{step === 'hear' ? hearing : t(advice[step])}</p>
    <VerseText {verse} view={step === 'line' ? 'whole' : 'pieces'} />
    <div class="act">
      {#if step === 'hear'}
        {#if recorded > 0}<div class="player"><VersePlayer verse={verse.id} /></div>{/if}
        <button type="button" class="progress-button main" onclick={heard}>{recorded > 0 ? 'I have heard it' : 'I have read it'}</button>
        {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
        {#if canCheck(verse)}<CheckLink verse={verse.id} />{/if}
      {:else}
        {#if canCheck(verse)}<CheckLink verse={verse.id} main />{/if}
        {#key step}<Rate {words} save={rate} />{/key}
      {/if}
    </div>
  </div>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .steps { list-style: none; margin: 1rem 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.25rem; max-width: 40rem; }
  .steps button {
    display: flex; flex-direction: column; align-items: center;
    width: 100%; height: 100%; min-height: 2.75rem; padding: 0.5rem 0.15rem;
    background: none; border: 0; border-bottom: 3px solid var(--line); color: var(--muted); cursor: pointer; font-size: 0.9rem; line-height: 1.3;
  }
  .steps button[aria-current] { color: var(--ink); border-color: var(--accent); font-weight: 600; }
  .hidden { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; white-space: nowrap; }
  .message { font-weight: 600; margin: 0.75rem 0 0; }
  .player { margin: 1.25rem 0; }
  .advice { color: var(--muted); }
  .level { margin: 0; color: var(--muted); }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    .steps { max-width: none; }
    .steps button { min-height: 3.5rem; font-size: 1rem; }
    .work > :global(.main), .act > :global(.main) { min-width: 14rem; min-height: 3.75rem; border-radius: 1.9rem; }
  }
  /* Sideways, the verse is on the left and what to do about it on the right, by the thumb. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: landscape) and (min-width: 64rem) {
    .work:has(.act) { display: grid; grid-template-columns: minmax(0, 1fr) 19rem; column-gap: 2.5rem; align-items: start; }
    .work > :global(*) { grid-column: 1; }
    .work > .act { grid-column: 2; grid-row: 1 / span 4; }
  }
</style>
