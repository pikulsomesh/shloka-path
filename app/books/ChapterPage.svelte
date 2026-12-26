<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { canChant } from '../device-voice/can-chant'
  import ChantFrom from '../device-voice/ChantFrom.svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import { frame } from '../lib/frame.svelte'
  import AaButton from '../lib/AaButton.svelte'
  import { t } from '../lib/labels'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { holdInView } from '../lib/scroll'
  import { countSyllables } from '../lib/sanskrit'
  import { saveScriptFont, useScriptFont } from '../lib/script-fonts'
  import { settings, show } from '../lib/settings.svelte'
  import type { PlayerLine, PlayerVerse } from '../player/catalog'
  import { sharedPlayer } from '../player/player.svelte'
  import Translated from '../meanings/Translated.svelte'
  import Pages from '../reader/Pages.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { allChoices, viewsOf, type OneView } from '../reader/views'
  import { linesOf, recordedIn } from './chant'
  import { detailedAt } from './detailed'
  import type { BookEntry } from './list'
  import { loadChapter, loadIndex } from './load'
  import OdiaLettersButton from './OdiaLettersButton.svelte'
  import { odia, odiaLetters } from './odia-letters.svelte'
  import { bookMeaning, loadBookMeanings, meaningsOf } from './meanings.svelte'
  import { nameOfBlock } from './name-of-block'
  import { keepPlaceIn } from './place'
  import type { BookVerse } from '../../tools/books/format'
  import type { BookIndex, IndexedChapter, PackedChapter } from './types'
  import Choice from '../lib/Choice.svelte'
  import { hasTones } from '../lib/tones'
  import { writeLine } from './write'
  import { chapterName, kindName } from './names'
  import { sayAbout, sayName, sayNote } from './words'
  import { languageName } from '../lib/text-language'

  let { book, division, chapter, verse }: { book: BookEntry; division: string; chapter: string; verse?: string } = $props()

  let index = $state.raw<BookIndex>()
  let blocks = $state.raw<PackedChapter>()
  /** The recorded chanting, by block. It comes a little after the chapter. */
  let recorded = $state.raw(new Map<number, PlayerLine[]>())
  let problem = $state<'' | 'missing' | 'offline'>('')

  const every = $derived(index?.divisions.flatMap((part) => part.chapters.map((entry) => ({ part, entry }))) ?? [])
  const at = $derived(every.findIndex(({ part, entry }) => part.id === division && entry.id === chapter))
  const here = $derived(every[at])
  const next = $derived(every[at + 1])
  const items = $derived(blocks?.map((block, i) => ({ id: String(i), block, i })) ?? [])
  type Item = (typeof items)[number]
  /** The last part of the address: the verse's number, or its place where it has none. */
  const nameOf = ({ i }: Pick<Item, 'i'>) => nameOfBlock(blocks!, i)
  let start = $derived(Math.max(0, items.findIndex((item) => nameOf(item) === verse)))
  const toned = $derived(blocks?.some(({ lines }) => lines.some(hasTones)) ?? false)
  const bookLanguage = $derived(index?.language ?? 'sa')
  const inOdia = $derived(bookLanguage === 'or')
  const letters = $derived(odiaLetters[odia.letters])
  $effect.pre(() => {
    frame.script = !inOdia
    return () => (frame.script = true)
  })
  $effect.pre(() => {
    if (inOdia && odia.letters === 'odia') useScriptFont('odia')
  })
  $effect(() => {
    if (inOdia && odia.letters === 'odia') saveScriptFont('odia')
  })

  $effect(() => {
    if (here) void loadBookMeanings(book.id, here.entry.file)
  })

  /** A metre that breaks the line in the right place. The books do not name their metres. */
  const BY_LENGTH: Record<number, string> = { 16: 'anushtubh', 22: 'trishtubh', 24: 'jagati', 28: 'vasantatilaka', 30: 'malini', 34: 'mandakranta', 38: 'shardulavikridita', 42: 'sragdhara' }
  /** How many lines have word breaks, and how many could. */
  const divided = $derived(blocks?.reduce((sum, { breaks }) => sum + Object.keys(breaks ?? {}).length, 0) ?? 0)
  const verseLines = $derived(blocks?.reduce((sum, { prose, lines }) => sum + (prose ? 0 : lines.length), 0) ?? 0)
  const metreOf = (line: string) => BY_LENGTH[countSyllables(line)] ?? 'prose'
  /** The stanzas of a song share one heading, and their lines are counted in beats, so none is broken at a syllable. */
  const isSong = (kind?: string) => !!kind?.startsWith('Song ')

  /** The Sanskrit of the chapter for the player, and the block each verse of it is. */
  const spoken = $derived.by(() => {
    // The voice does not sing the tones of the Veda, and without them the chanting would be wrong.
    if (!blocks || !here || toned || !canChant(`book/${book.id}`, 'sa')) return []
    const section = chapterName(here.entry, here.part)
    return blocks.flatMap((block, i) => {
      if ((block.language ?? bookLanguage) !== 'sa' || !block.lines.length) return []
      const words = block.lines[0]!.split(' ')
      const verse: PlayerVerse = {
        id: `book/${book.id}/${division}/${chapter}/${nameOf({ i })}`,
        label: block.number ? t`Verse ${block.number}` : `${words.slice(0, 3).join(' ')}${words.length > 3 ? '…' : ''}`,
        text: { id: `book/${book.id}`, title: book.title, sanskrit: true },
        sectionId: `${division}/${chapter}`,
        section,
        metre: block.prose ? 'prose' : undefined,
        lines: linesOf(block),
        page: `#/book/${book.id}/${division}/${chapter}/${nameOf({ i })}`,
      }
      return { verse, block: i }
    })
  })
  const chanted = $derived(spoken.map(({ verse, block }) => ({ verse, lines: recorded.get(block) ?? [] })))
  const placeOf = $derived(new Map(spoken.map(({ block }, at) => [block, at])))

  // The page turns with the chanting.
  const player = sharedPlayer()
  const heard = $derived(player.active ? spoken.find(({ verse }) => verse.id === player.item?.verse.id)?.block : undefined)
  $effect(() => {
    const block = heard
    if (block !== undefined && settings.pages !== 'scroll' && !document.getElementById(`block-${block}`)) untrack(() => (start = block))
  })

  /** A line that holds two quarters, each closed by a bar or a comma, breaks between them on a narrow screen. */
  const quarters = (line: string) => line.split(/(?<=[।,]) (?=\S)/)

  async function open() {
    problem = ''
    try {
      index = await loadIndex(book.id)
      const found = index.divisions.find(({ id }) => id === division)?.chapters.find(({ id }) => id === chapter)
      if (!found) return (problem = 'missing')
      blocks = await loadChapter(book.id, division, found)
      // Without a connection the chapter can still be read.
      recordedIn(book.id, index.divisions.length, division, chapter, blocks).then((lines) => (recorded = lines), () => {})
      await tick()
      if (settings.pages !== 'scroll') return
      const target = verse ? blocks.findIndex((_, i, all) => nameOfBlock(all, i) === verse) : -1
      const block = target >= 0 && document.getElementById(`block-${target}`)
      if (block) void holdInView(block)
      else keepPlaceIn(book.id, `${division}/${chapter}`)
    } catch {
      problem = 'offline'
    }
  }

  function place(first: Item, last: Item): string {
    const name = chapterName(here!.entry, here!.part)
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
      if (top >= 0) keepPlaceIn(book.id, top === 0 ? `${division}/${chapter}` : `${division}/${chapter}/${nameOfBlock(blocks, top)}`)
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
    {#if every[at - 1]}{const { part, entry } = $derived(every[at - 1]!)}<a class="back" href="#/book/{book.id}/{part.id}/{entry.id}">{chapterName(entry, part.id === division ? undefined : part)}</a>{:else}<span></span>{/if}
    {#if every[at + 1]}{const { part, entry } = $derived(every[at + 1]!)}<a class="go" href="#/book/{book.id}/{part.id}/{entry.id}">{chapterName(entry, part.id === division ? undefined : part)}</a>{:else}<span></span>{/if}
  </nav>
{/snippet}

{#snippet script()}{#if inOdia}<OdiaLettersButton />{:else}<AaButton />{/if}{/snippet}


{#snippet intro(entry: IndexedChapter)}
  {#if bookLanguage !== 'sa'}
    <p class="note">
      {#if blocks?.some(({ language }) => language === 'sa')}This is in {languageName(bookLanguage)}, except the verses marked “in Sanskrit”.{:else}This is in {languageName(bookLanguage)}.{/if}
    </p>
  {/if}
  {#if entry.title}<p class="title" lang={bookLanguage === 'sa' ? 'sa' : undefined}>{sayName(entry.title)}</p>{/if}
  {#if detailedAt(entry)}<p><a class="go" href={detailedAt(entry)}>Read {t(entry.detailedPart ?? 'this chapter')} with word breaks and meanings</a></p>{/if}
  {#if here?.part.note}<p class="part">{sayNote(here.part.note)}</p>{/if}
  {#if entry.note}<p class="note">{sayNote(entry.note)}</p>{/if}
  {#if divided}
    <p class="note">
      {#if divided < verseLines}{divided} of the {verseLines} lines here have word breaks.{:else}Every line here has word breaks.{/if}
      {sayAbout(index?.breaks ?? '')}
    </p>
  {/if}
{/snippet}

{#snippet tones()}
  <Choice label="Tone marks" bind:value={settings.tones} options={[{ value: 'on', label: 'Show' }, { value: 'off', label: 'Hide' }]} />
{/snippet}

{#snippet views()}
  <div class="four"><Choice label="View" hideLabel bind:value={settings.view} options={allChoices} /></div>
{/snippet}

{#snippet aboutTones()}
  {#if toned && settings.tones === 'on'}<p class="key">A line below a letter means a low tone. One line above means a raised or falling tone, and two lines a long one. Learn the tones from a teacher: these marks are only a reminder. While they are shown, long vowels are not underlined.</p>{/if}
{/snippet}

{#snippet one(block: BookVerse, i: number)}
    {const language = $derived(block.language ?? bookLanguage)}
    {const sanskrit = $derived(language === 'sa')}
    <div class={{ block: true, prose: block.prose }} id="block-{i}" style:--lines={block.lines.length}>
      {#if isSong(block.kind)}
        {#if block.kind !== blocks?.[i - 1]?.kind}<h2>{sayName(block.kind!)}</h2>{/if}
      {:else if block.kind}<p class="speaker">{#if sanskrit && bookLanguage !== 'sa'}{kindName(block.kind)}, in Sanskrit{:else}{kindName(block.kind)}{/if}</p>{/if}
      {#if block.speaker}<p class="speaker" lang={language === 'or' ? letters.lang : language}>{language === 'or' ? letters.show(block.speaker) : writeLine(block.speaker, language, settings.script)}</p>{/if}
      {#each sanskrit ? viewsOf(settings.view === 'meaning' ? 'printed' : settings.view, linesOf(block)) : ['printed' as OneView] as view, v (view)}
      {#if v > 0}<div class="again"></div>{/if}
      {#each block.lines as line, l (l)}
      {#if sanskrit}
          {const breaks = $derived(block.breaks?.[l])}
          <SanskritLine line={linesOf(block)[l]!} {view} metre={block.prose ? 'prose' : isSong(block.kind) ? 'song' : metreOf(line)} end={l === block.lines.length - 1 ? '॥' : '।'} />
          {#if breaks && settings.view === 'meaning'}<p class="words" lang="sa">{breaks.words.split(' ').map((word) => word.split('+').map((part) => show(part)).join(' + ')).join(' · ')}</p>{/if}
        {:else if language === 'or'}
          <p class="plain" lang={letters.lang}>{letters.show(line)}{block.prose ? '' : l === block.lines.length - 1 ? ' ॥' : ' ।'}</p>
        {:else}
          <p class="plain" lang={language}>{#each quarters(line) as quarter, q (q)}<span>{writeLine(quarter, language, settings.script)}</span>{' '}{/each}</p>
        {/if}
      {/each}
      {/each}
      {#if placeOf.has(i)}<ChantFrom items={chanted} at={placeOf.get(i)!} />{/if}
      {#if block.meaning && (settings.pages === 'scroll' || settings.withMeaning === 'on')}
        {const meaning = $derived(bookMeaning(book.id, here!.entry.file, `${division}/${chapter}/${nameOf({ i })}`, block.meaning))}
        <p class="meaning"><Translated {...meaning} /></p>
      {/if}
      {#if block.number}<span class="number"><span class="sr-only">Verse{' '}</span>{block.number}</span>{/if}
    </div>
{/snippet}

{#if blocks && here && settings.pages !== 'scroll'}
  <Pages title={sayName(book.title)} {items} {start} {place} {onturn} close="#/book/{book.id}" list="#/book/{book.id}/{division}" redraw={[blocks, odia.letters, meaningsOf(book.id, here.entry.file)]} letters={!inOdia} sanskrit={bookLanguage === 'sa'} views={divided ? views : undefined}>
    {#snippet choices()}{#if toned}{@render tones()}{/if}{#if inOdia}<OdiaLettersButton />{/if}{/snippet}
    {#snippet item({ block, i })}
      {#if i === 0}{@render intro(here.entry)}{@render aboutTones()}{/if}
      <div class={{ odia: inOdia }} data-script={inOdia ? odia.letters : undefined}>{@render one(block, i)}</div>
    {/snippet}
    {#snippet after()}<p><a class="go" href="#/download/{book.id}/{division}/{chapter}">Download this chapter</a></p>{/snippet}
    {#snippet finish()}
      {#if next}<a class="last" href="#/book/{book.id}/{next.part.id}/{next.entry.id}">Next chapter</a>
      {:else}<a class="last" href="#/book/{book.id}">Finish</a>{/if}
    {/snippet}
  </Pages>
{:else}
<p class="book"><a class="back" href="#/book/{book.id}">{sayName(book.title)}</a> <LanguageTag language={bookLanguage} /></p>
<h1>{here ? chapterName(here.entry, here.part) : sayName(book.title)}</h1>

{#if problem === 'missing'}
  <p>This chapter is not in the book. <a class="within" href="#/book/{book.id}">See all chapters</a>.</p>
{:else if problem === 'offline'}
  <p role="alert">This chapter is not saved on this device, and it could not be loaded. <button type="button" onclick={open}>Try again</button></p>
{:else if !blocks || !here}
  <p role="status">Loading the chapter</p>
{:else}
  {@render intro(here.entry)}
  <div class="tools">{@render script()}<DisplayButton sanskrit={bookLanguage === 'sa'} /></div>
  {#if divided}{@render views()}{/if}
  {#if toned}{@render tones()}{@render aboutTones()}{/if}

  <div class={{ text: true, odia: inOdia }} data-script={inOdia ? odia.letters : undefined}>
    {#each blocks as block, i (i)}{@render one(block, i)}{/each}
  </div>
  <p><a class="go" href="#/download/{book.id}/{division}/{chapter}">Download this chapter</a></p>
  {@render turn()}
{/if}
{/if}

<style>
  .book { margin: 0; }
  h1 { margin-top: 0; }
  .title, .speaker { color: var(--muted); font-family: var(--script); }
  .speaker { margin: 0.5rem 0 0.25rem; font-size: 1.15rem; }
  .note { padding: 0.75rem 1rem; border-radius: 0.75rem; background: var(--accent-wash); }
  .part, .key { color: var(--muted); font-size: 0.9rem; }
  .tools { display: flex; justify-content: flex-end; position: sticky; top: var(--above); z-index: 1; background: var(--paper); }
  .block { position: relative; padding: 0.75rem 0 0.75rem 3rem; scroll-margin-top: 4rem; }
  .number { position: absolute; left: 0; top: 1.25rem; color: var(--muted); font-size: 0.9rem; font-variant-numeric: tabular-nums; }
  .plain { max-width: none; font-family: var(--script); margin: 0 0 0.35em; font-size: calc(1.45rem * var(--scale)); line-height: 1.95; overflow-wrap: anywhere; }
  /* Both halves of a short couplet share a row where they fit, as they are printed. */
  .odia .plain { display: inline-block; margin-right: 0.6em; font-family: var(--script); }
  /* On one row down to a small phone. */
  .four :global(.options span) { padding: 0 clamp(0.25rem, 1.8vw, 0.9rem); font-size: clamp(0.75rem, 3.3vw, 1rem); }
  .again { margin: 0.9rem 0; border-top: 1px dashed var(--line); }
  .words { max-width: none; margin: 0 0 0.75em; color: var(--muted); font: calc(1.1rem * var(--scale))/1.6 var(--script); }
  .plain span { display: inline-block; }
  .prose { color: var(--muted); }
  @supports (overflow-anchor: auto) {
    /* Only on the long page. A page of verses measures each one, and a guessed height would make it start again. */
    .text .block { --rows: 1; content-visibility: auto; contain-intrinsic-size: auto calc(1.5rem + var(--lines) * (var(--rows) * 1.75 + 0.35) * 1.45rem * var(--scale)); }
  }
  @media (max-width: 40rem) {
    .block { padding-left: 2.4rem; }
    .text .block { --rows: 2; }
  }
  nav { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; margin: 1.5rem 0; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media print { .tools, nav { display: none; } }
</style>
