<script lang="ts">
  import { untrack } from 'svelte'
  import { steps, type Rating, type Step, type WordKey } from './format'
  import { nextStep, wordsOf } from './path'
  import { progress } from './progress.svelte'
  import Rate from './Rate.svelte'
  import VerseText from './VerseText.svelte'
  import type { LessonVerse } from './verses'

  let { verse, next }: { verse: LessonVerse; next?: LessonVerse } = $props()

  const names: Record<Step, string> = { hear: 'Hear it', pieces: 'In pieces', line: 'Whole lines', memory: 'From memory' }
  const advice: Record<Step, string> = {
    hear: 'There is no recording of this verse yet. Read it slowly to yourself, a piece at a time.',
    pieces: 'Say it aloud, pausing at each hyphen. Then join the pieces.',
    line: 'Say each line aloud in one breath, without pausing inside words.',
    memory: 'Recite the verse aloud without looking. Then show it and compare.',
  }

  let step = $state<Step | 'done'>(untrack(() => nextStep(progress.done, verse.id) ?? 'done'))
  let shown = $state(false)
  let message = $state('')
  let failed = $state(false)

  const finished = $derived(progress.done.get(verse.id))
  const words = $derived(wordsOf(verse).flat())

  function go(to: Step | 'done') {
    step = to
    shown = false
  }

  function open(to: Step) {
    message = ''
    go(to)
  }

  async function heard() {
    failed = false
    try {
      await progress.record({ kind: 'step', verse: verse.id, step: 'hear' })
      go('pieces')
    } catch {
      failed = true
    }
  }

  async function rate(rating: Rating, hard: WordKey[]) {
    if (step === 'done' || step === 'hear') return
    await progress.record({ kind: 'step', verse: verse.id, step, rating, ...(hard.length > 0 && { words: hard }) })
    if (rating === 'missed') {
      message = 'Try this step once more, as slowly as you like.'
      go(step)
      return
    }
    message = ''
    go(steps[steps.indexOf(step) + 1] ?? nextStep(progress.done, verse.id) ?? 'done')
  }
</script>

<p class="back"><a href="#/practise">All levels</a></p>
<h1>{verse.title}</h1>

<ol class="steps">
  {#each steps as name, index (name)}
    <li>
      <button type="button" aria-current={step === name ? 'step' : undefined} onclick={() => open(name)}>
        <span class="count" aria-hidden="true">{finished?.has(name) ? '✓' : index + 1}</span>
        {names[name]}{#if finished?.has(name)}<span class="hidden">, done</span>{/if}
      </button>
    </li>
  {/each}
</ol>

<p class="message" role="status">{message}</p>

{#if step === 'done'}
  <VerseText {verse} view="whole" />
  <p>You have finished this verse. Open any step above to practise it again.</p>
  {#if next}<p><a class="button main" href="#/practise/{next.id}">Next: {next.title}</a></p>{/if}
{:else}
  <p class="advice">{advice[step]}</p>
  {#if step === 'memory' && !shown}
    <button type="button" class="button main" onclick={() => (shown = true)}>Show the verse</button>
  {:else}
    <VerseText {verse} view={step === 'hear' || step === 'pieces' ? 'pieces' : 'whole'} />
    {#if (step === 'hear' || step === 'pieces') && !verse.breaksApproved}
      <p class="label">Word breaks unreviewed</p>
    {/if}
    {#if step === 'hear'}
      <button type="button" class="button main" onclick={heard}>I have read it</button>
      {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
    {:else}
      {#key step}<Rate {words} save={rate} />{/key}
    {/if}
  {/if}
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .steps { list-style: none; margin: 1rem 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.25rem; max-width: 40rem; }
  .steps button {
    width: 100%; height: 100%; min-height: 2.75rem; padding: 0.5rem 0.15rem;
    background: none; border: 0; border-bottom: 3px solid var(--line); color: var(--muted); cursor: pointer; font-size: 0.9rem; line-height: 1.3;
  }
  .steps button[aria-current] { color: var(--ink); border-color: var(--mark); font-weight: 600; }
  .count { display: block; }
  .hidden { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; white-space: nowrap; }
  .message { font-weight: 600; margin: 0.75rem 0 0; }
  .advice { color: var(--muted); }
  .label { display: inline-block; margin: 0 0 1rem; padding: 0.1rem 0.6rem; font-size: 0.85rem; background: var(--mark-wash); color: var(--mark); border-radius: 0.3rem; }
</style>
