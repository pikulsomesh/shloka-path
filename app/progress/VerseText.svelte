<script lang="ts">
  import { wordsOf, type PathVerse } from './path'
  import type { WordKey } from './format'
  import { show } from './show.svelte'

  let { verse, view, only, mark }: {
    verse: PathVerse
    view: 'pieces' | 'whole'
    /** Show just this line, counting from 0. */
    only?: number
    /** The word to point out. */
    mark?: WordKey
  } = $props()

  const lines = $derived(wordsOf(verse).filter((_, index) => only === undefined || index === only))
</script>

<div class={['verse', show.script === 'devanagari' && 'deva', mark && 'context']} lang={show.lang}>
  {#each lines as words, index (index)}
    <p>
      {#each words as word (word.key)}
        <span class:mark={word.key === mark}>{#if view === 'whole'}{show.text(word.printed)}{:else}{#each word.easy.split('-') as piece, at (at)}{#if at > 0}<i>-</i><wbr />{/if}{show.text(piece)}{/each}{/if}</span>{' '}
      {/each}
    </p>
  {/each}
</div>

<style>
  .verse { font: 1.6rem/1.7 var(--verse); margin: 1.25rem 0; overflow-wrap: anywhere; }
  .deva { font-family: var(--deva); }
  p { margin: 0; max-width: none; }
  i { font-style: normal; color: var(--mark); padding: 0 0.1em; }
  .context { font-size: 1.2rem; color: var(--muted); }
  .mark { color: var(--ink); font-weight: 700; }
</style>
