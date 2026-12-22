<script lang="ts">
  import { onMount, tick } from 'svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { holdInView } from '../lib/scroll'
  import { countSyllables } from '../lib/sanskrit'
  import { saveScriptFont, useScriptFont } from '../lib/script-fonts'
  import { settings } from '../lib/settings.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import type { BookEntry } from './list'
  import { loadChapter, loadIndex } from './load'
  import { LANGUAGES } from './languages'
  import OdiaLettersButton from './OdiaLettersButton.svelte'
  import { odia, odiaLetters } from './odia-letters.svelte'
  import { keepPlaceIn } from './place'
  import type { BookIndex, PackedChapter } from './types'
  import { writeLine } from './write'

  let { book, division, chapter, verse }: { book: BookEntry; division: string; chapter: string; verse?: string } = $props()

  let index = $state.raw<BookIndex>()
  let blocks = $state.raw<PackedChapter>()
  let problem = $state<'' | 'missing' | 'offline'>('')

  const every = $derived(index?.divisions.flatMap((part) => part.chapters.map((entry) => ({ part, entry }))) ?? [])
  const at = $derived(every.findIndex(({ part, entry }) => part.id === division && entry.id === chapter))
  const here = $derived(every[at])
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

  async function open() {
    problem = ''
    try {
      index = await loadIndex(book.id)
      const found = index.divisions.find(({ id }) => id === division)?.chapters.find(({ id }) => id === chapter)
      if (!found) return (problem = 'missing')
      blocks = await loadChapter(book.id, division, found)
      await tick()
      const target = verse ? blocks.findIndex(({ number }, i) => number === verse || `x${i}` === verse) : -1
      const block = target >= 0 && document.getElementById(`block-${target}`)
      if (block) void holdInView(block)
      else keepPlaceIn(book.id, `${division}/${chapter}`)
    } catch {
      problem = 'offline'
    }
  }

  let waiting: ReturnType<typeof setTimeout> | undefined
  function noteScroll() {
    clearTimeout(waiting)
    waiting = setTimeout(() => {
      if (!blocks) return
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
    {#if every[at - 1]}{const { part, entry } = $derived(every[at - 1]!)}<a href="#/book/{book.id}/{part.id}/{entry.id}">← {part.id === division ? `Chapter ${entry.id}` : `${part.title} ${entry.id}`}</a>{:else}<span></span>{/if}
    {#if every[at + 1]}{const { part, entry } = $derived(every[at + 1]!)}<a href="#/book/{book.id}/{part.id}/{entry.id}">{part.id === division ? `Chapter ${entry.id}` : `${part.title} ${entry.id}`} →</a>{:else}<span></span>{/if}
  </nav>
{/snippet}

<p class="book"><a href="#/book/{book.id}">{book.title}</a>{#if bookLanguage !== 'sa'}{' '}<span class="language">{LANGUAGES[bookLanguage]}</span>{/if}</p>
<h1>{here ? `${here.part.title} ${here.entry.id}` : book.title}</h1>

{#if problem === 'missing'}
  <p>This chapter is not in the book. <a href="#/book/{book.id}">See all chapters</a>.</p>
{:else if problem === 'offline'}
  <p role="alert">This chapter is not saved on this device, and it could not be loaded. <button type="button" onclick={open}>Try again</button></p>
{:else if !blocks || !here}
  <p role="status">Loading the chapter</p>
{:else}
  {#if here.entry.title}<p class="title" lang={inOdia ? 'en' : 'sa'}>{here.entry.title}</p>{/if}
  {#if here.entry.detailed}<p><a href="#/read/{here.entry.detailed}-1">Read this chapter with word breaks and meanings</a></p>{/if}
  {#if here.entry.note}<p class="note">{here.entry.note}</p>{/if}
  <div class="tools">
    {#if inOdia}<OdiaLettersButton />{:else}<ScriptButton />{/if}
    <DisplayButton sanskrit={bookLanguage === 'sa'} />
  </div>

  <div class={{ text: true, odia: inOdia }} data-script={inOdia ? odia.letters : undefined}>
    {#each blocks as block, i (i)}
      {const language = $derived(block.language ?? bookLanguage)}
      {const sanskrit = $derived(language === 'sa')}
      <div class={{ block: true, prose: block.prose }} id="block-{i}" style:--lines={block.lines.length}>
        {#if block.kind}<p class="speaker" lang="en">{block.kind}</p>{/if}
        {#if block.speaker}<p class="speaker" lang={language === 'or' ? letters.lang : language}>{language === 'or' ? letters.show(block.speaker) : writeLine(block.speaker, language, settings.script)}</p>{/if}
        {#each block.lines as line, l (l)}
{#if sanskrit}
            <SanskritLine line={{ printed: line, easy: line, words: [] }} view="printed" metre={block.prose ? 'prose' : metreOf(line)} end={l === block.lines.length - 1 ? '॥' : '।'} />
          {:else if language === 'or'}
            <p class="plain" lang={letters.lang}>{letters.show(line)}{block.prose ? '' : l === block.lines.length - 1 ? ' ॥' : ' ।'}</p>
          {:else}
            <p class="plain" lang={language}>{writeLine(line, language, settings.script)}</p>
          {/if}
        {/each}
        {#if block.meaning}<p class="meaning">{block.meaning} <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a></p>{/if}
        {#if block.number}<span class="number"><span class="sr-only">Verse{' '}</span>{block.number}</span>{/if}
      </div>
    {/each}
  </div>
  {@render turn()}
{/if}

<style>
  .book { margin: 0; }
  .language { padding: 0.1rem 0.6rem; border-radius: 1rem; background: var(--accent-wash); font-size: 0.85rem; }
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
  @media print { .tools, nav { display: none; } }
</style>
