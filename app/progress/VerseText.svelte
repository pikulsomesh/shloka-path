<script lang="ts">
  import type { Verse } from '../../content/types'
  import { settings, show } from '../lib/settings.svelte'
  import type { WordKey } from './format'
  import { wordsOf } from './path'
  import Pieces from './Pieces.svelte'

  interface Props {
    verse: Verse
    view: 'pieces' | 'whole'
    /** Show just this line, counting from 0. */
    only?: number
    /** The word to point out. */
    mark?: WordKey
  }
  let { verse, view, only, mark }: Props = $props()

  const lines = $derived(wordsOf(verse).filter((_, index) => only === undefined || index === only))
</script>

<div class={{ deva: settings.script === 'devanagari', context: mark !== undefined }} lang="sa" data-testid="verse">
  {#if verse.speaker && only === undefined}
    <p class="speaker">{show(view === 'pieces' ? verse.speaker.easy : verse.speaker.printed)}</p>
  {/if}
  {#each lines as words, index (index)}
    <p>
      {#each words as word, at (word.key)}{at > 0 ? ' ' : ''}<span class={{ mark: word.key === mark }}
          >{#if view === 'pieces'}<Pieces easy={word.easy} />{:else}{show(word.printed)}{/if}</span
        >{/each}
    </p>
  {/each}
</div>

<style>
  div { margin: 1.25rem 0; font: calc(1.6rem * var(--scale)) / 1.75 var(--verse); overflow-wrap: anywhere; }
  .deva { font-family: var(--deva); line-height: 1.95; }
  p { margin: 0; max-width: none; }
  .speaker { font-size: 0.8em; color: var(--muted); }
  .context { font-size: calc(1.2rem * var(--scale)); color: var(--muted); }
  .mark { color: var(--ink); font-weight: 700; }
</style>
