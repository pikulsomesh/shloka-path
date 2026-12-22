<script lang="ts">
  import type { Meanings, Verse, Word } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { versePanels } from '../lib/plugins'
  import { settings } from '../lib/settings.svelte'
  import { songStarting, verseTitle, type Section } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { piecesOf, verseSource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import MeaningLabel from '../review/MeaningLabel.svelte'
  import SanskritLine from './SanskritLine.svelte'
  import SecondLine from './SecondLine.svelte'
  import WordList from './WordList.svelte'

  interface Props {
    verse: Verse
    section: Section
    /** The id of its text. */
    text: string
    view: 'easy' | 'printed'
    /** The only verse on the page, so there is room for everything about it. */
    alone: boolean
    /** The longer meanings of the text, once they are here. */
    longer?: Meanings
    /** Meanings in simple words, by verse. */
    simple?: Record<string, string>
    onpick: (line: number, words: Word[]) => void
  }
  let { verse, section, text, view, alone, longer, simple, onpick }: Props = $props()

  const title = $derived(verseTitle(verse, section))
  /** A page of several verses names a song once, where it starts. */
  const song = $derived(alone ? verse.song : songStarting(section, verse))
  const more = $derived(longer?.verses[verse.id])
  const meaning = $derived.by(() => {
    const easy = settings.depth === 'simple' && simple?.[verse.id]
    if (easy) return { source: verseSource(verse, 'simple'), english: easy }
    const english = more?.meaning ?? verse.meaning
    return english ? { source: verseSource(verse), english } : undefined
  })
  const beside = versePanels.filter(({ place }) => place === 'title')
  const withMeaning = $derived(settings.withMeaning === 'on')
</script>

<article id={verse.id} class={{ alone, both: alone && withMeaning }} data-script={settings.script} aria-labelledby="{verse.id}-title">
  <div class="say">
    {#if section.verses[0] === verse && title !== section.title}<p class="section">{section.title}</p>{/if}
    {#if song}<p class="song">Song {song}</p>{/if}
    <header>
      <h2 id="{verse.id}-title">{title}</h2>
      {#if verse.review.breaks === 'unreviewed'}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
      <span class="beside">{#each beside as { component: Panel }, i (i)}<Panel {verse} />{/each}</span>
    </header>
    {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} {view} metre="prose" /></div>{/if}
    {#each verse.lines as line, i (i)}
      <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} onpick={(words) => onpick(i, words)} />
      <SecondLine {line} {view} />
    {/each}
  </div>

  {#if withMeaning}
    <div class="means">
      {#if meaning}<p class="meaning"><Meaning {...meaning} /></p>{/if}
      {#if alone}
        {#if settings.depth === 'full' && more?.explanation}<p><Meaning source={verseSource(verse, 'explanation')} english={more.explanation} /></p>{/if}
        {#if settings.depth === 'full' && more?.uncertain}<p class="doubt"><Meaning source={verseSource(verse, 'uncertain')} english={more.uncertain} /></p>{/if}
        {#if more}<p class="source"><MeaningLabel id="sense/{text}/{verse.id}" meaning={more} {verse} /></p>{/if}
        <h3>Word by word</h3>
        <WordList {verse} {onpick} />
        <TranslationNote of={piecesOf(verse)} />
      {/if}
    </div>
  {/if}
  {#if alone}<p class="more"><a class="go" href="#/verse/{verse.id}">More about this verse</a></p>{/if}
</article>

<style>
  article { padding: 0.9rem 0; }
  article:not(.alone) { border-bottom: 1px solid var(--line); }
  .alone { --line-size: 1.7rem; padding-top: 0.25rem; }
  .section { margin: 0 0 0.4rem; font: 600 1.1rem/1.4 var(--verse); }
  .song { margin: 0 0 0.25rem; color: var(--accent); font: 600 1rem var(--ui); }
  header { display: flex; align-items: center; gap: 0.75rem; min-height: 1.75rem; margin-bottom: 0.35rem; }
  .beside { display: inline-flex; margin-left: auto; }
  h2 { margin: 0; font: 400 0.9rem var(--ui); color: var(--muted); }
  h3 { margin: 1.25rem 0 0.25rem; font-size: 1.1rem; }
  .speaker, .source { color: var(--muted); }
  .meaning { margin: 0.35rem 0 0; }
  .alone .meaning { margin-top: 0.75rem; font-size: 1.1rem; }
  .doubt { color: var(--accent); }
  .source { font-size: 0.9rem; }
  .more a { line-height: 2.75rem; text-decoration: none; }
  @media (min-width: 60rem) {
    .both { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 3rem; align-items: start; }
    .both .say { --quarter: block; position: sticky; top: 5rem; }
    .both .meaning { margin-top: 0; }
    .both .more { grid-column: 2; }
    .alone:not(.both) { max-width: 46rem; margin: 0 auto; }
  }
</style>
