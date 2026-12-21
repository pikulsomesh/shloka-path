<script lang="ts">
  import { breakPoints, tokens } from './model'

  let { printed, easy = $bindable() }: { printed: string; easy: string } = $props()

  const words = $derived(tokens(printed))
  const easyWords = $derived(tokens(easy))

  /** Where the hyphens are now, counted in letters of the printed word. */
  function breaksIn(word: string): Set<number> {
    const found = new Set<number>()
    let at = 0
    for (const letter of word) {
      if (letter === '-') found.add(at)
      else at += letter.length
    }
    return found
  }

  function chunks(word: string, i: number) {
    const now = breaksIn(easyWords[i] ?? word)
    const stops = [...new Set([...breakPoints(word), ...now])].sort((a, b) => a - b)
    return [0, ...stops].map((from, n) => ({ from, text: word.slice(from, stops[n]), broken: now.has(from) }))
  }

  function toggle(i: number, at: number) {
    easy = words
      .map((word, n) => {
        const now = breaksIn(easyWords[n] ?? word)
        if (n === i && !now.delete(at)) now.add(at)
        return [0, ...[...now].sort((a, b) => a - b)].map((from, k, all) => word.slice(from, all[k + 1])).join('-')
      })
      .join(' ')
  }
</script>

<p class="hint" id="break-hint">Tap a dot to add a break. Tap a hyphen to remove it.</p>
<div class="line" role="group" aria-label="Breaks" aria-describedby="break-hint">
  {#each words as word, i (i)}
    <span class="word">
      {#each chunks(word, i) as chunk (chunk.from)}
        {#if chunk.from > 0}
          <button
            type="button"
            aria-pressed={chunk.broken}
            aria-label="Break between {word.slice(0, chunk.from)} and {word.slice(chunk.from)}"
            onclick={() => toggle(i, chunk.from)}>{chunk.broken ? '-' : '·'}</button>
        {/if}<span>{chunk.text}</span>
      {/each}
    </span>
  {/each}
</div>

<style>
  .hint { color: var(--muted); }
  .line { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; font: 1.5rem/2.75rem var(--verse); }
  .word { display: flex; flex-wrap: wrap; }
  button {
    min-width: 1.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
    cursor: pointer;
  }
  button[aria-pressed='true'] { color: var(--accent); background: var(--accent-wash); font-weight: 700; }
</style>
