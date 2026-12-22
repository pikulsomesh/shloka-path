<script lang="ts">
  import { tick } from 'svelte'
  import type { Name } from '../../content/types'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { names } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource, type Piece } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import '../progress/buttons.css'
  import NameRow from './NameRow.svelte'
  import { loadQuestions, makeRound, type Question, type QuestionFile } from './questions'

  let file = $state.raw<QuestionFile>()
  let failed = $state(false)
  let questions = $state.raw<Question[]>([])
  let at = $state(0)
  let tapped = $state.raw<Name>()
  let heading = $state<HTMLElement>()

  // Kept only while this page is open. Nothing is scored or saved.
  const asked = new Set<number>()
  let missed = $state.raw<number[]>([])

  const now = $derived(questions[at])
  const meanings = $derived(questions.flatMap(({ options }) => options.map((name): Piece => [nameSource(name), name.meaning])))

  function start() {
    questions = makeRound(file!, names, missed, asked)
    for (const { answer } of questions) asked.add(answer.n)
    missed = []
    at = 0
    tapped = undefined
  }

  loadQuestions().then((loaded) => { file = loaded; start() }, () => (failed = true))

  function tap(option: Name) {
    if (tapped || !now) return
    tapped = option
    if (option !== now.answer) missed = [...missed, now.answer.n]
  }

  async function onward(step: () => void) {
    step()
    await tick()
    heading?.focus() // The button that was pressed has gone.
  }

  const next = () => { at += 1; tapped = undefined }
</script>

{#snippet sanskrit(name: Name)}<span class="sanskrit" lang={scripts[settings.script].lang}>{show(name.roman)}</span>{/snippet}
{#snippet meaning(name: Name)}<Meaning source={nameSource(name)} english={name.meaning} />{/snippet}

{#if failed}
  <p>The questions could not be loaded. Check your connection, then open this page again.</p>
{:else if now}
  <div class="round" role="group" aria-labelledby="name-question">
    <p class="quiet">{at + 1} of {questions.length}</p>
    <p id="name-question" tabindex="-1" bind:this={heading}>
      {now.way === 'meaning' ? 'What does this name mean?' : 'Which name means this?'}
      <span class="ask">{#if now.way === 'meaning'}{@render sanskrit(now.answer)}{:else}{@render meaning(now.answer)}{/if}</span>
    </p>
    <div class="options">
      {#each now.options as option (option.n)}
        <button
          type="button"
          class={{ 'progress-button': true, right: tapped && option === now.answer, wrong: tapped === option && option !== now.answer }}
          aria-pressed={tapped === option}
          aria-disabled={tapped !== undefined}
          onclick={() => tap(option)}
        >{#if now.way === 'meaning'}{@render meaning(option)}{:else}{@render sanskrit(option)}{/if}</button>
      {/each}
    </div>
    <p class="answer" role="status">
      {#if tapped === now.answer}<strong>Yes.</strong>{:else if tapped}<strong>Not this one.</strong> It is “{#if now.way === 'meaning'}{@render meaning(now.answer)}{:else}{@render sanskrit(now.answer)}{/if}”.{/if}
    </p>
    {#if tapped}
      <button type="button" class="filled" onclick={() => onward(next)}>{at + 1 === questions.length ? 'Finish' : 'Next'}</button>
    {/if}
  </div>
{:else if file}
  <p tabindex="-1" bind:this={heading}>
    These are the five names you just met.
    {#if missed.length > 0}Any that you missed come back in the next five.{/if}
  </p>
  <ul>
    {#each questions as { answer } (answer.n)}<NameRow name={answer} />{/each}
  </ul>
  <button type="button" class="filled" onclick={() => onward(start)}>Five more</button>
{/if}

{#if file}
  <p class="quiet note">
    <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
    These meanings come from the 1927 translation or were written by Claude. No person has checked them yet.
  </p>
  <TranslationNote of={meanings} />
{/if}

<style>
  .round { max-width: 40rem; min-height: 25.5rem; }
  .quiet { color: var(--muted); }
  .note { max-width: 40rem; margin-top: 1.5rem; }
  [tabindex='-1']:focus { outline: none; }
  .ask { display: block; margin: 0.5rem 0 1rem; font-size: 1.4em; }
  .sanskrit { font-family: var(--script); overflow-wrap: anywhere; }
  .ask .sanskrit { font-size: calc(1.3em * var(--scale)); line-height: 1.5; }
  .options { display: grid; gap: 0.6rem; }
  .options .progress-button { width: 100%; text-align: left; }
  .options .sanskrit { font-size: 1.3em; }
  .options .right { border-color: var(--accent); background: var(--accent-wash); color: var(--accent); }
  .options .wrong { border: 1px dashed var(--muted); background: none; color: var(--muted); }
  .answer { min-height: 3.1em; }
  ul { list-style: none; margin: 1rem 0 1.5rem; padding: 0; border-top: 1px solid var(--line); }
</style>
