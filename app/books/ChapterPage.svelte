<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import ChantFrom from '../device-voice/ChantFrom.svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { t } from '../lib/labels'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { holdInView } from '../lib/scroll'
  import { countSyllables } from '../lib/sanskrit'
  import { saveScriptFont, useScriptFont } from '../lib/script-fonts'
  import { settings } from '../lib/settings.svelte'
  import type { PlayerVerse } from '../player/catalog'
  import { sharedPlayer } from '../player/player.svelte'
  import Pages from '../reader/Pages.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import type { BookEntry } from './list'
  import { loadChapter, loadIndex } from './load'
  import OdiaLettersButton from './OdiaLettersButton.svelte'
  import { odia, odiaLetters } from './odia-letters.svelte'
  import { chapterName, keepPlaceIn } from './place'
  import type { Line } from '../../content/types'
  import type { BookVerse } from '../../tools/books/format'
  import type { BookIndex, IndexedChapter, PackedChapter } from './types'
  import { writeLine } from './write'

  let { book, division, chapter, verse }: { book: BookEntry; division: string; chapter: string; verse?: string } = $props()

  let index = $state.raw<BookIndex>()
  let blocks = $state.raw<PackedChapter>()
  let problem = $state<'' | 'missing' | 'offline'>('')

  const every = $derived(index?.divisions.flatMap((part) => part.chapters.map((entry) => ({ part, entry }))) ?? [])
  const at = $derived(every.findIndex(({ part, entry }) => part.id === division && entry.id === chapter))
  const here = $derived(every[at])
  const next = $derived(every[at + 1])
  const items = $derived(blocks?.map((block, i) => ({ id: String(i), block, i })) ?? [])
  type Item = (typeof items)[number]
  /** The last part of the address: the verse's number, or its place where it has none. */
  const nameOf = ({ block, i }: Item) => block.number ?? `x${i}`
  let start = $derived(Math.max(0, items.findIndex((item) => nameOf(item) === verse)))
  const bookLanguage = $derived(index?.language ?? 'sa')
  const inOdia = $derived(bookLanguage === 'or')
  const letters = $derived(odiaLetters[odia.letters])
  $effect.pre(() => {
    if (inOdia && odia.letters === 'odia') useScriptFont('odia')
  })
  $effect(() => {
    if (inOdia && odia.letters === 'odia') saveScriptFont('odia')
  })

  /** A metre that breaks the line in the right place. The books do not name their metres. */
  const BY_LENGTH: Record<number, string> = { 16: 'anushtubh', 22: 'trishtubh', 24: 'jagati', 28: 'vasantatilaka', 30: 'malini', 34: 'mandakranta', 38: 'shardulavikridita', 42: 'sragdhara' }
  const metreOf = (line: string) => BY_LENGTH[countSyllables(line)] ?? 'prose'
  /** The stanzas of a song share one heading, and their lines are counted in beats, so none is broken at a syllable. */
  const isSong = (kind?: string) => !!kind?.startsWith('Song ')

  /** The Sanskrit of the chapter for the computer voice, and the block each verse of it is. */
  const spoken = $derived.by(() => {
    if (!blocks || !here) return []
    const section = chapterName(here.part.title, here.entry.id)
    return blocks.flatMap((block, i) => {
      if ((block.language ?? bookLanguage) !== 'sa' || !block.lines.length) return []
      const words = block.lines[0]!.split(' ')
      const verse: PlayerVerse = {
        id: `book/${book.id}/${division}/${chapter}/${nameOf({ id: '', block, i })}`,
        label: block.number ? t`Verse ${block.number}` : `${words.slice(0, 3).join(' ')}${words.length > 3 ? '…' : ''}`,
        text: { id: `book/${book.id}`, title: book.title, sanskrit: true },
        sectionId: `${division}/${chapter}`,
        section,
        metre: block.prose ? 'prose' : undefined,
        lines: linesOf(block),
        audioReview: 'unreviewed',
        page: `#/book/${book.id}/${division}/${chapter}/${nameOf({ id: '', block, i })}`,
      }
      return { verse, block: i }
    })
  })
  const verses = $derived(spoken.map(({ verse }) => verse))
  const placeOf = $derived(new Map(spoken.map(({ block }, at) => [block, at])))

  /** The same objects for the page and the player, so that the line being chanted lights up. */
  const shownLines = new WeakMap<BookVerse, Line[]>()
  function linesOf(block: BookVerse): Line[] {
    let lines = shownLines.get(block)
    if (!lines) shownLines.set(block, (lines = block.lines.map((line) => ({ printed: line, easy: line, words: [] }))))
    return lines
  }

  // The page turns with the chanting.
  const player = sharedPlayer()
  const heard = $derived(player.active ? spoken.find(({ verse }) => verse === player.item?.verse)?.block : undefined)
  $effect(() => {
    const block = heard
    if (block !== undefined && settings.pages !== 'scroll' && !document.getElementById(`block-${block}`)) untrack(() => (start = block))
  })

  async function open() {
    problem = ''
    try {
      index = await loadIndex(book.id)
      const found = index.divisions.find(({ id }) => id === division)?.chapters.find(({ id }) => id === chapter)
      if (!found) return (problem = 'missing')
      blocks = await loadChapter(book.id, division, found)
      await tick()
      if (settings.pages !== 'scroll') return
      const target = verse ? blocks.findIndex(({ number }, i) => number === verse || `x${i}` === verse) : -1
      const block = target >= 0 && document.getElementById(`block-${target}`)
      if (block) void holdInView(block)
      else keepPlaceIn(book.id, `${division}/${chapter}`)
    } catch {
      problem = 'offline'
    }
  }

  function place(first: Item, last: Item): string {
    const name = chapterName(here!.part.title, here!.entry.id)
    const end = items.findLast(({ block }) => block.number)?.block.number
    const numbers = items.slice(first.i, last.i + 1).flatMap(({ block }) => block.number ?? [])
    if (!numbers.length || !end) return name
    return `${name} · ${numbers.length === 1 ? t`Verse ${numbers[0]!} of ${end}` : t`Verses ${numbers[0]!} to ${numbers.at(-1)!} of ${end}`}`
  }

  function onturn(first: Item) {
    const at = `${division}/${chapter}${first.i ? `/${nameOf(first)}` : ''}`
    keepPlaceIn(book.id, at)
    // The address follows without a new step in the history, so that Back leaves the chapter at once.
    history.replaceState(history.state, '', `#/book/${book.id}/${at}`)
  }

  let waiting: ReturnType<typeof setTimeout> | undefined
  function noteScroll() {
    clearTimeout(waiting)
    waiting = setTimeout(() => {
      if (!blocks || settings.pages !== 'scroll') return
      const top = blocks.findIndex((_, i) => (document.getElementById(`block-${i}`)?.getBoundingClientRect().bottom ?? 0) > 80)
      if (top >= 0) keepPlaceIn(book.id, top === 0 ? `${division}/${chapter}` : `${division}/${chapter}/${blocks[top]!.number ?? `x${top}`}`)
    }, 300)
  }

  onMount(() => {
    void open()
    return () => clearTimeout(waiting)
  })
</script>

<svelte:window onscroll={noteScroll} />

{#snippet turn()}
  <nav aria-label="Chapters">
    {#if every[at - 1]}{const { part, entry } = $derived(every[at - 1]!)}<a href="#/book/{book.id}/{part.id}/{entry.id}">← {part.id === division ? `Chapter ${entry.id}` : chapterName(part.title, entry.id)}</a>{:else}<span></span>{/if}
    {#if every[at + 1]}{const { part, entry } = $derived(every[at + 1]!)}<a href="#/book/{book.id}/{part.id}/{entry.id}">{part.id === division ? `Chapter ${entry.id}` : chapterName(part.title, entry.id)} →</a>{:else}<span></span>{/if}
  </nav>
{/snippet}

{#snippet script()}{#if inOdia}<OdiaLettersButton />{:else}<ScriptButton />{/if}{/snippet}

{#snippet nothing()}{/snippet}

{#snippet intro(entry: IndexedChapter)}
  {#if entry.title}<p class="title" lang={bookLanguage === 'sa' ? 'sa' : 'en'}>{entry.title}</p>{/if}
  {#if entry.detailed}<p><a href="#/read/{entry.detailed}-1">Read {entry.detailedPart ?? 'this chapter'} with word breaks and meanings</a></p>{/if}
  {#if entry.note}<p class="note">{entry.note}</p>{/if}
{/snippet}

{#snippet one(block: BookVerse, i: number)}
    {const language = $derived(block.language ?? bookLanguage)}
    {const sanskrit = $derived(language === 'sa')}
    <div class={{ block: true, prose: block.prose }} id="block-{i}" style:--lines={block.lines.length}>
      {#if isSong(block.kind)}
        {#if block.kind !== blocks?.[i - 1]?.kind}<h2>{block.kind}</h2>{/if}
      {:else if block.kind}<p class="speaker" lang="en">{block.kind}</p>{/if}
      {#if block.speaker}<p class="speaker" lang={language === 'or' ? letters.lang : language}>{language === 'or' ? letters.show(block.speaker) : writeLine(block.speaker, language, settings.script)}</p>{/if}
      {#each block.lines as line, l (l)}
      {#if sanskrit}
          <SanskritLine line={linesOf(block)[l]!} view="printed" metre={block.prose ? 'prose' : isSong(block.kind) ? 'song' : metreOf(line)} end={l === block.lines.length - 1 ? '॥' : '।'} />
        {:else if language === 'or'}
          <p class="plain" lang={letters.lang}>{letters.show(line)}{block.prose ? '' : l === block.lines.length - 1 ? ' ॥' : ' ।'}</p>
        {:else}
          <p class="plain" lang={language}>{writeLine(line, language, settings.script)}</p>
        {/if}
      {/each}
      {#if placeOf.has(i)}<ChantFrom {verses} at={placeOf.get(i)!} />{/if}
      {#if block.meaning}<p class="meaning">{block.meaning} <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a></p>{/if}
      {#if block.number}<span class="number"><span class="sr-only">Verse{' '}</span>{block.number}</span>{/if}
    </div>
{/snippet}

{#if blocks && here && settings.pages !== 'scroll'}
  <Pages title={book.title} {items} {start} {place} {onturn} close="#/book/{book.id}" list="#/book/{book.id}/{division}" redraw={[blocks, odia.letters]} letters={inOdia ? nothing : undefined} sanskrit={bookLanguage === 'sa'}>
    {#snippet choices()}{#if inOdia}<div class="letters"><OdiaLettersButton /></div>{/if}{/snippet}
    {#snippet item({ block, i })}
      {#if i === 0}{@render intro(here.entry)}{/if}
      <div class={{ odia: inOdia }} data-script={inOdia ? odia.letters : undefined}>{@render one(block, i)}</div>
    {/snippet}
    {#snippet after()}<p><a href="#/download/{book.id}/{division}/{chapter}">Download this chapter</a></p>{/snippet}
    {#snippet finish()}
      {#if next}<a class="last" href="#/book/{book.id}/{next.part.id}/{next.entry.id}">Next chapter</a>
      {:else}<a class="last" href="#/book/{book.id}">Finish</a>{/if}
    {/snippet}
  </Pages>
{:else}
<p class="book"><a href="#/book/{book.id}">{book.title}</a> <LanguageTag language={bookLanguage} /></p>
<h1>{here ? chapterName(here.part.title, here.entry.id) : book.title}</h1>

{#if problem === 'missing'}
  <p>This chapter is not in the book. <a href="#/book/{book.id}">See all chapters</a>.</p>
{:else if problem === 'offline'}
  <p role="alert">This chapter is not saved on this device, and it could not be loaded. <button type="button" onclick={open}>Try again</button></p>
{:else if !blocks || !here}
  <p role="status">Loading the chapter</p>
{:else}
  {@render intro(here.entry)}
  <div class="tools">{@render script()}<DisplayButton sanskrit={bookLanguage === 'sa'} /></div>

  <div class={{ text: true, odia: inOdia }} data-script={inOdia ? odia.letters : undefined}>
    {#each blocks as block, i (i)}{@render one(block, i)}{/each}
  </div>
  <p><a href="#/download/{book.id}/{division}/{chapter}">Download this chapter</a></p>
  {@render turn()}
{/if}
{/if}

<style>
  .book { margin: 0; }
  .book a { line-height: 2.75rem; }
  h1 { margin-top: 0; }
  .title, .speaker { color: var(--muted); font-family: var(--script); }
  .speaker { margin: 0.5rem 0 0.25rem; font-size: 1.15rem; }
  .note { padding: 0.75rem 1rem; border-radius: 0.75rem; background: var(--accent-wash); }
  .tools { display: flex; justify-content: flex-end; position: sticky; top: var(--above); z-index: 1; background: var(--paper); }
  .block { position: relative; padding: 0.75rem 0 0.75rem 3rem; scroll-margin-top: 4rem; }
  .number { position: absolute; left: 0; top: 1.25rem; color: var(--muted); font-size: 0.9rem; font-variant-numeric: tabular-nums; }
  .plain { max-width: none; margin: 0 0 0.35em; font-size: calc(1.45rem * var(--scale)); line-height: 1.95; }
  /* Both halves of a short couplet share a row where they fit, as they are printed. */
  .odia .plain { display: inline-block; margin-right: 0.6em; font-family: var(--script); }
  .prose { color: var(--muted); }
  @supports (overflow-anchor: auto) {
    .block { --rows: 1; content-visibility: auto; contain-intrinsic-size: auto calc(1.5rem + var(--lines) * (var(--rows) * 1.75 + 0.35) * 1.45rem * var(--scale)); }
  }
  @media (max-width: 40rem) {
    .block { --rows: 2; padding-left: 2.4rem; }
  }
  nav { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; margin: 1.5rem 0; }
  nav a { line-height: 2.75rem; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .letters { margin: 1.25rem 0; }
  @media print { .tools, nav { display: none; } }
</style>
