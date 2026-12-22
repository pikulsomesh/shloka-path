<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte'
  import { scripts, toScript } from '../lib/scripts'
  import { showIn } from '../lib/settings.svelte'
  import '../progress/buttons.css'
  import type { Letter } from './lessons'
  import type { Question } from './questions'
  import type { Course } from './scripts'

  let { course, make, save, children }: {
    course: Course
    make: () => Question[]
    /** Called once, after the last question. */
    save: (right: Letter[], missed: Letter[]) => Promise<unknown>
    /** Where to go next, shown at the end. */
    children: Snippet
  } = $props()

  let questions = $state.raw(untrack(() => make()))
  let at = $state(0)
  let tapped = $state<string>()
  let missed = $state<Letter[]>([])
  let mistakes = $state(0)
  let stage = $state<'asking' | 'saving' | 'saved' | 'failed'>('asking')
  let heading = $state<HTMLElement>()

  const now = $derived(questions[at]!)
  const other = $derived(now.way === 'read' ? 'roman' : course)
  const inScript = (roman: string) => toScript(roman, course)

  function tap(option: string) {
    if (tapped !== undefined) return
    tapped = option
    if (option === now.ask) return
    mistakes += 1
    if (now.letter && !missed.includes(now.letter)) missed = [...missed, now.letter]
  }

  async function onward() {
    if (at + 1 === questions.length) await finish()
    else {
      at += 1
      tapped = undefined
    }
    await tick()
    heading?.focus() // The button that was pressed has gone.
  }

  async function finish() {
    stage = 'saving'
    const asked = new Set(questions.flatMap(({ letter }) => letter ?? []))
    try {
      await save([...asked].filter((letter) => !missed.includes(letter)), missed)
      stage = 'saved'
    } catch {
      stage = 'failed'
    }
  }

  async function again() {
    questions = make()
    at = 0
    tapped = undefined
    missed = []
    mistakes = 0
    stage = 'asking'
    await tick()
    heading?.focus()
  }
</script>

{#snippet text(roman: string, script: Course | 'roman')}
  <span class={script === 'roman' ? 'roman' : 'shape'} data-script={script} lang={scripts[script].lang}>{script === 'roman' ? showIn('roman', roman) : inScript(roman)}</span>
{/snippet}

{#if stage === 'asking'}
  <div class="round" role="group" aria-labelledby="round-question">
    <p class="quiet">{at + 1} of {questions.length}</p>
    <p id="round-question" tabindex="-1" bind:this={heading}>
      {now.way === 'find' ? 'Which one is this?' : now.letter ? 'How is this read?' : 'Which name is this?'}
      <span class="ask">{@render text(now.ask, now.way === 'read' ? course : 'roman')}</span>
    </p>
    <div class="options">
      {#each now.options as option (option)}
        <button
          type="button"
          class={{ 'progress-button': true, right: tapped !== undefined && option === now.ask, wrong: tapped === option && option !== now.ask }}
          aria-pressed={tapped === option}
          aria-disabled={tapped !== undefined}
          onclick={() => tap(option)}
        >{@render text(option, other)}</button>
      {/each}
    </div>
    <p class="answer" role="status">
      {#if tapped === now.ask}<strong>Yes.</strong>{:else if tapped !== undefined}<strong>Not this one.</strong> It is {@render text(now.ask, other)}.{/if}
    </p>
    {#if tapped !== undefined}
      <button type="button" class="filled" onclick={onward}>{at + 1 === questions.length ? 'Finish' : 'Next'}</button>
    {/if}
  </div>
{:else}
  <div class="round">
    <p tabindex="-1" role="status" bind:this={heading}>
      {#if stage === 'saving'}Saving…
      {:else if stage === 'failed'}This round could not be saved.
      {:else if mistakes === 0}<strong>All {questions.length} right.</strong> These letters come back in a day or more, so that they stay with you.
      {:else}<strong>{questions.length - mistakes} of {questions.length} right.</strong> {missed.length > 0 ? 'What you missed comes back tomorrow.' : 'The letters come back in a day or more, so that they stay with you.'}{/if}
    </p>
    {#if stage === 'failed'}<button type="button" class="filled" onclick={finish}>Try again</button>{/if}
    {#if stage === 'saved'}
      {@render children()}
      <p><button type="button" class="progress-button" onclick={again}>Another round</button></p>
    {/if}
  </div>
{/if}

<style>
  .round { max-width: 40rem; min-height: 19rem; }
  .quiet { color: var(--muted); }
  [tabindex='-1']:focus { outline: none; }
  .ask { display: block; margin: 0.5rem 0; font-size: 1.9em; }
  .options { display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .shape { font: 1.5em/1.5 var(--script); overflow-wrap: anywhere; }
  .roman { font: 1.2em/1.5 var(--verse); overflow-wrap: anywhere; }
  .options .progress-button { min-width: 4rem; }
  .right { border-color: var(--accent); background: var(--accent-wash); color: var(--accent); }
  .options .wrong { border: 1px dashed var(--muted); background: none; color: var(--muted); }
  .answer { min-height: 2.4em; }
</style>
