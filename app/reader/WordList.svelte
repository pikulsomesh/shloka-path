<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { show } from '../lib/settings.svelte'
  import WordMeaning from '../meanings/WordMeaning.svelte'

  /** Every word of a verse with its meaning. */
  let { verse, onpick }: { verse: Verse; onpick: (line: number, words: Word[]) => void } = $props()
</script>

<ul>
  {#each verse.lines as line, i (i)}
    {#each line.words as word, k (k)}
      <li>
        <button type="button" class="opens" onclick={() => onpick(i, [word])}>
          <span class="sanskrit" lang="sa">{word.parts.map((part) => show(part)).join(' + ')}</span>
          <span class="meaning"><WordMeaning {word} /></span>
        </button>
      </li>
    {/each}
  {/each}
</ul>

<style>
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 0 2rem; }
  button { display: block; width: 100%; padding: 0.5rem 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  @media (hover: hover) {
    button:hover { background: var(--accent-wash); }
  }
  .sanskrit { display: block; font: calc(1.25rem * var(--scale))/1.45 var(--script); }
  .meaning { display: block; color: var(--muted); }
</style>
