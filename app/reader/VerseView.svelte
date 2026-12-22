<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { versePanels } from '../lib/plugins'
  import { settings, show } from '../lib/settings.svelte'
  import { nameOf } from '../lib/text'
  import Commentary from './Commentary.svelte'
  import SanskritLine from './SanskritLine.svelte'

  interface Props {
    verse: Verse
    title: string
    onpick: (line: number, words: Word[]) => void
  }
  let { verse, title, onpick }: Props = $props()

  const beside = versePanels.filter(({ place }) => place === 'title')
  const below = versePanels.filter(({ place }) => place === 'below')
</script>

<article id={verse.id} data-script={settings.script} aria-labelledby="{verse.id}-title">
  <header>
    <h3 id="{verse.id}-title">{title}</h3>
    {#if verse.review.breaks === 'unreviewed'}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
    {#if beside.length > 0}<span class="beside">{#each beside as { component: Panel }, i (i)}<Panel {verse} />{/each}</span>{/if}
  </header>

  <div>
  {#if verse.speaker}<p class="sanskrit speaker" lang="sa">{show(settings.view === 'easy' ? verse.speaker.easy : verse.speaker.printed)}</p>{/if}
  {#if settings.view === 'meaning'}
    <ul class="names">
      {#each verse.lines as line, i (i)}
        {#each line.words as word, k (k)}
          <li>
            <button type="button" onclick={() => onpick(i, [word])}>
              <span class="sanskrit" lang="sa">{word.parts.map((part) => show(part)).join(' + ')}</span>
              <span class="meaning">{nameOf(word)?.meaning ?? word.meaning ?? ''}</span>
            </button>
          </li>
        {/each}
      {/each}
    </ul>
  {:else}
    {#each verse.lines as line, i (i)}
      <SanskritLine {line} view={settings.view} metre={verse.metre} end={dandaAfter(verse, i)} onpick={(words) => onpick(i, words)} />
    {/each}
  {/if}
  </div>
  {#if verse.meaning}<p class="meaning">{verse.meaning}</p>{/if}
  {#if verse.commentary}
    <Commentary title="Translation and commentary" source="R. A. Sastry, 1927, with Śaṅkara’s comments mixed in." text={verse.commentary} />
  {/if}
  {#each below as { component: Panel }, i (i)}<Panel {verse} />{/each}
</article>

<style>
  article { padding: 1.5rem 0; border-top: 1px solid var(--line); scroll-margin-top: calc(var(--bar, 4rem) + 0.25rem); }
  header { display: flex; align-items: baseline; gap: 0.75rem; margin-bottom: 0.35rem; }
  .beside { display: inline-flex; align-self: center; margin-left: auto; }
  h3 { margin: 0; font: 400 0.9rem var(--ui); color: var(--muted); }
  .sanskrit { font-family: var(--script); }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: left; }
  @media (hover: hover) {
    .names button:hover { background: var(--accent-wash); }
  }
  .speaker { color: var(--muted); }
  .names { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 0 2rem; }
  .names button { display: block; width: 100%; padding: 0.5rem 0; }
  .names .sanskrit { display: block; font-size: calc(1.25rem * var(--scale)); line-height: 1.45; }
  .meaning { display: block; color: var(--muted); }
  /* A tablet held upright shows the meaning beside the verse, whose quarters then each have a row of their own. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: portrait) and (max-width: 67.99rem) {
    article:has(> .meaning):has(> div > :global(.line)) { --quarter: block; --line-size: 1.65rem; display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); column-gap: 2rem; }
    article > :global(*) { grid-column: 1 / -1; }
    article > div:not(:last-child) { grid-column: 1; }
    article > .meaning { grid-column: 2; margin: 0.6rem 0 0; }
  }
</style>
