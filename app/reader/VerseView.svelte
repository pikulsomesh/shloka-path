<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { versePanels } from '../lib/plugins'
  import { settings, show } from '../lib/settings.svelte'
  import Meaning from '../meanings/Meaning.svelte'
  import { piecesOf, verseSource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import Commentary from './Commentary.svelte'
  import SanskritLine from './SanskritLine.svelte'
  import SecondLine from './SecondLine.svelte'
  import WordList from './WordList.svelte'

  interface Props {
    verse: Verse
    title: string
    onpick: (line: number, words: Word[]) => void
  }
  let { verse, title, onpick }: Props = $props()

  const beside = versePanels.filter(({ place }) => place === 'title')
  const below = versePanels.filter(({ place }) => place === 'below')
</script>

<article id={verse.id} style:--lines={verse.lines.length} data-script={settings.script} aria-labelledby="{verse.id}-title">
  <header>
    <h3 id="{verse.id}-title"><a class="go" href="#/verse/{verse.id}">{title}</a></h3>
    {#if verse.review.breaks === 'unreviewed'}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
    {#if beside.length > 0}<span class="beside">{#each beside as { component: Panel }, i (i)}<Panel {verse} />{/each}</span>{/if}
  </header>

  <div class="text">
    {#if verse.speaker}<p class="sanskrit speaker" lang="sa">{show(settings.view === 'easy' ? verse.speaker.easy : verse.speaker.printed)}</p>{/if}
    {#if settings.view === 'meaning'}
      <WordList {verse} {onpick} />
    {:else}
      {#each verse.lines as line, i (i)}
        <SanskritLine {line} view={settings.view} metre={verse.metre} end={dandaAfter(verse, i)} onpick={(words) => onpick(i, words)} />
        <SecondLine {line} view={settings.view} />
      {/each}
    {/if}
  </div>
  {#if verse.meaning}<p class="meaning"><Meaning source={verseSource(verse)} english={verse.meaning} /></p>{/if}
  {#if settings.view === 'meaning'}<TranslationNote of={piecesOf(verse)} />
  {:else if verse.meaning}<TranslationNote of={[[verseSource(verse), verse.meaning]]} />{/if}
  {#if verse.commentary}
    <Commentary title="Translation and commentary" source="R. A. Sastry, 1927, with Śaṅkara’s comments mixed in." text={verse.commentary} />
  {/if}
  {#each below as { component: Panel }, i (i)}<Panel {verse} />{/each}
</article>

<style>
  /* Verses far from the screen are laid out only when they come near it. Without scroll anchoring they would jump. */
  @supports (overflow-anchor: auto) {
    /* A close guess at the height until then: the heading, the closed "Meaning and explanation" row, and its lines, which take two rows each on a phone. */
    article { --rows: 1; content-visibility: auto; contain-intrinsic-size: auto calc(4.9rem + var(--lines) * (var(--rows) * 1.75 + 0.35) * 1.45rem * var(--scale)); }
  }
  @media (max-width: 40rem) {
    article { --rows: 2; }
  }
  @media (min-width: 60rem) {
    article { --rows: 1.15; } /* The letters are larger there. */
  }
  article { padding: 1.5rem 0; border-top: 1px solid var(--line); scroll-margin-top: calc(var(--bar, 4rem) + var(--above) + 0.25rem); }
  header { display: flex; align-items: baseline; gap: 0.75rem; margin-bottom: 0.35rem; }
  .beside { display: inline-flex; align-self: center; margin-left: auto; }
  h3 { margin: 0; font: 400 0.9rem var(--ui); color: var(--muted); }
  h3 a { position: relative; min-height: 0; }
  /* The number is small, so the area around it can be tapped too. */
  h3 a::before { content: ''; position: absolute; inset: -0.75rem -0.5rem; }
  .sanskrit { font-family: var(--script); }
  .speaker { color: var(--muted); }
  .meaning { display: block; color: var(--muted); }
  /* A tablet held upright shows the meaning beside the verse, whose quarters then each have a row of their own. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: portrait) and (max-width: 67.99rem) {
    article:has(> .meaning):has(> .text > :global(.line)) { --quarter: block; --line-size: 1.65rem; display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); column-gap: 2rem; }
    article > :global(*) { grid-column: 1 / -1; }
    article > .text { grid-column: 1; }
    article > .meaning { grid-column: 2; margin: 0.6rem 0 0; }
  }
</style>
