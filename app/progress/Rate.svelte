<script lang="ts">
  import { show } from '../lib/settings.svelte'
  import type { Rating, WordKey } from './format'
  import type { PathWord } from './path'

  let { words = [], save }: {
    /** The words to choose from when a try was not easy. With none, a rating is saved at once. */
    words?: PathWord[]
    save: (rating: Rating, words: WordKey[]) => Promise<void>
  } = $props()

  const choices: { rating: Rating; label: string }[] = [
    { rating: 'easy', label: 'Easy' },
    { rating: 'shaky', label: 'Shaky' },
    { rating: 'missed', label: 'Missed' },
  ]

  let rating = $state<Rating>()
  let hard = $state<WordKey[]>([])
  let busy = $state(false)
  let failed = $state(false)

  async function finish(value: Rating) {
    busy = true
    failed = false
    try {
      await save(value, value === 'easy' ? [] : hard)
      rating = undefined
      hard = []
    } catch {
      failed = true
    } finally {
      busy = false
    }
  }

  function choose(value: Rating) {
    rating = value
    if (value === 'easy' || words.length === 0) void finish(value)
  }

  const toggle = (key: WordKey) => {
    hard = hard.includes(key) ? hard.filter((each) => each !== key) : [...hard, key]
  }
</script>

<div role="group" aria-labelledby="rate-question">
  <p id="rate-question" class="question">How did it go?</p>
  <div class="row rating">
    {#each choices as choice (choice.rating)}
      <button type="button" class="progress-button" aria-pressed={rating === choice.rating} disabled={busy} onclick={() => choose(choice.rating)}>
        {choice.label}
      </button>
    {/each}
  </div>
</div>

{#if rating && rating !== 'easy' && words.length > 0}
  <div role="group" aria-labelledby="hard-question">
    <p id="hard-question" class="question">Which words were difficult? They will come back for review.</p>
    <div class="row">
      {#each words as word (word.key)}
        <button type="button" class="progress-button word" lang="sa"
          aria-pressed={hard.includes(word.key)} disabled={busy} onclick={() => toggle(word.key)}>{show(word.printed)}</button>
      {/each}
    </div>
    <button type="button" class="progress-button main" disabled={busy} onclick={() => rating && finish(rating)}>
      {hard.length > 0 ? 'Save and go on' : 'Go on without choosing'}
    </button>
  </div>
{/if}
{#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}

<style>
  .question { margin: 1.25rem 0 0.6rem; font-weight: 600; }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 1rem; }
  .word { font: 1.15rem/1.4 var(--script); overflow-wrap: anywhere; }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    .rating { display: grid; grid-template-columns: repeat(3, 1fr); max-width: 40rem; }
    .rating button { min-height: 3.75rem; border-radius: 1.9rem; }
  }
</style>
