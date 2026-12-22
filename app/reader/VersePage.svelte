<script lang="ts">
  import type { Word } from '../../content/types'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import { arrow } from '../lib/keys'
  import { dandaAfter } from '../lib/metre'
  import { versePanels } from '../lib/plugins'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { findVerse, texts, verseTitle } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { piecesOf, verseSource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import { couldBeMade, recordedVerse } from '../player/source'
  import VersePlayer from '../player/VersePlayer.svelte'
  import Commentary from './Commentary.svelte'
  import SanskritLine from './SanskritLine.svelte'
  import SecondLine from './SecondLine.svelte'
  import { direction } from './swipe'
  import WordDetails from './WordDetails.svelte'
  import WordList from './WordList.svelte'

  /** #/verse/vsn-names-43. Without a verse it shows the first of the names. */
  let { rest }: { rest: string[] } = $props()

  const found = $derived(findVerse(rest[0] ?? '') ?? findVerse('vsn-names-1') ?? { verse: texts[0]!.verses[0]!, text: texts[0]! })
  const verse = $derived(found.verse)
  const text = $derived(found.text)
  const at = $derived(text.verses.indexOf(verse))
  const before = $derived(text.verses[at - 1])
  const after = $derived(text.verses[at + 1])
  const title = $derived(verseTitle(verse, text.sections.find(({ verses }) => verses.includes(verse))!))
  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')

  let picked = $state.raw<{ line: number; words: Word[] } | null>(null)
  let start: Touch | null = null

  // Another verse starts at its top.
  $effect(() => {
    void verse
    window.scrollTo(0, 0)
  })

  function ontouchend(event: TouchEvent) {
    const end = event.changedTouches[0]
    const way = start && end ? direction(start, end, innerWidth) : null
    start = null
    const next = way === 'next' ? after : way === 'previous' ? before : undefined
    if (next && !picked) location.hash = `#/verse/${next.id}`
  }

  function onkeydown(event: KeyboardEvent) {
    const step = arrow(event)
    const next = step > 0 ? after : step < 0 ? before : undefined
    if (next) location.hash = `#/verse/${next.id}`
  }
</script>

<!-- A swipe or an arrow key does the same as the links under the verse. -->
<svelte:window ontouchstart={(event) => (start = event.touches.length === 1 ? event.touches[0]! : null)} {ontouchend} {onkeydown} />

<p class="back"><a href="#/read/{verse.id}">{text.title}</a></p>
<div class="head">
  <h1>{title}</h1>
  <span class="tools"><a class="record" href="#/voice/{verse.id}" aria-label="Record this verse in a voice you know">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
    </a><ScriptButton /><DisplayButton /></span>
</div>
<div class="about">
  {#if verse.song}<span class="song">Song {verse.song}</span>{/if}
  {#if verse.review.breaks === 'unreviewed'}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
  {#key verse}{#each versePanels.filter(({ place }) => place === 'title') as { component: Panel }, i (i)}<Panel {verse} page />{/each}{/key}
</div>

<div class="sides">
  <div class="say">
    <div class="verse">
      {#if verse.speaker}<SanskritLine line={verse.speaker} {view} metre="prose" /><SecondLine line={verse.speaker} {view} />{/if}
      {#each verse.lines as line, i (i)}
        <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} onpick={(words) => (picked = { line: i, words })} />
        <SecondLine {line} {view} />
      {/each}
    </div>

    <nav aria-label="Other verses">
      {#if before}<a class="back" href="#/verse/{before.id}" rel="prev">Previous</a>{/if}
      {#if after}<a class="next go" href="#/verse/{after.id}" rel="next">Next</a>{/if}
    </nav>

    {#if recordedVerse(verse.id) || couldBeMade(verse.id)}<div class="player"><VersePlayer verse={verse.id} /></div>{/if}
  </div>
  <div>
    {#if verse.meaning}
      <h2>Meaning</h2>
      <p><Meaning source={verseSource(verse)} english={verse.meaning} /></p>
    {/if}
    <h2>Word by word</h2>
    <WordList {verse} onpick={(line, words) => (picked = { line, words })} />
    <TranslationNote of={piecesOf(verse)} />
    {#if verse.commentary}
      <Commentary title="Translation and commentary" source="R. A. Sastry, 1927, with Śaṅkara’s comments mixed in." text={verse.commentary} />
    {/if}
    {#key verse}{#each versePanels.filter(({ place }) => place === 'below') as { component: Panel }, i (i)}<Panel {verse} page />{/each}{/key}
  </div>
</div>

{#if picked}
  {#key picked}<WordDetails {verse} {...picked} onclose={() => (picked = null)} />{/key}
{/if}

<style>
  .back { margin: 0; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; position: relative; }
  .tools { display: flex; flex: none; }
  .record { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; }
  .record svg { width: 1.4rem; height: 1.4rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  .song { margin-right: 0.75rem; color: var(--muted); }
  .about { display: flex; align-items: center; min-height: 1.5rem; }
  .verse { --line-size: 1.75rem; margin: 1.25rem 0; }
  .player { margin: 1.25rem 0; }
  nav { display: flex; justify-content: space-between; border-block: 1px solid var(--line); }
  nav a { min-width: 5rem; line-height: 3.25rem; }
  .next { margin-left: auto; text-align: right; }
  /* On a tablet the verse and its meanings stand side by side, and the verse stays in view while the meanings scroll. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    .sides { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); column-gap: 2.5rem; align-items: start; }
    .say { --quarter: block; position: sticky; top: 1rem; }
    nav a { line-height: 3.75rem; }
    .sides h2:first-child { margin-top: 1.25rem; }
  }
</style>
