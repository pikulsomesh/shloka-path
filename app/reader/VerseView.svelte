<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { settings, show } from '../lib/settings.svelte'
  import { nameOf } from '../lib/text'
  import SanskritLine from './SanskritLine.svelte'

  interface Props {
    verse: Verse
    title: string
    onpick: (line: number, words: Word[]) => void
  }
  let { verse, title, onpick }: Props = $props()
</script>

<article id={verse.id} data-script={settings.script} aria-labelledby="{verse.id}-title">
  <header>
    <h2 id="{verse.id}-title">{title}</h2>
    {#if verse.review.breaks === 'unreviewed'}<span class="unreviewed">Unreviewed</span>{/if}
  </header>

  {#if verse.speaker}<p class="sanskrit speaker" lang="sa">{show(settings.view === 'easy' ? verse.speaker.easy : verse.speaker.printed)}</p>{/if}
  {#if settings.view === 'meaning'}
    <ul class="names">
      {#each verse.lines as line, i (i)}
        {#each line.words as word, k (k)}
          <li>
            <button type="button" onclick={() => onpick(i, [word])}>
              <span class="sanskrit" lang="sa">{word.parts.map(show).join(' + ')}</span>
              <span class="meaning">{nameOf(word)?.meaning ?? word.meaning ?? ''}</span>
            </button>
          </li>
        {/each}
      {/each}
    </ul>
  {:else}
    {#each verse.lines as line, i (i)}
      <SanskritLine {line} view={settings.view} metre={verse.metre} end={i === verse.lines.length - 1 ? '॥' : '।'} onpick={(words) => onpick(i, words)} />
    {/each}
  {/if}
  {#if verse.meaning}<p class="meaning">{verse.meaning}</p>{/if}
</article>

<style>
  /* Verses far from the screen are laid out only when they come near it. Without scroll anchoring they would jump. */
  @supports (overflow-anchor: auto) {
    article { content-visibility: auto; contain-intrinsic-size: auto 12rem; }
  }
  article { padding: 1.5rem 0; border-top: 1px solid var(--line); scroll-margin-top: 4.5rem; }
  header { display: flex; align-items: baseline; gap: 0.75rem; margin-bottom: 0.35rem; }
  h2 { margin: 0; font: 400 0.9rem var(--ui); color: var(--muted); }
  .sanskrit { font-family: var(--verse); }
  [data-script='devanagari'] .sanskrit { font-family: var(--deva); }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: left; }
  @media (hover: hover) {
    }
  .speaker { color: var(--muted); }
  .names { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 0 2rem; }
  .names button { display: block; width: 100%; padding: 0.5rem 0; }
  .names .sanskrit { display: block; font-size: calc(1.25rem * var(--scale)); line-height: 1.45; }
  .meaning { display: block; color: var(--muted); }
</style>
