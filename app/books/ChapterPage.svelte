<script lang="ts">
  import { onMount, tick } from 'svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { holdInView } from '../lib/scroll'
  import { countSyllables } from '../lib/sanskrit'
  import { settings } from '../lib/settings.svelte'
  import { playerKeys } from '../player/keys'
  import Controls from '../player/Controls.svelte'
  import { playerSession } from '../player/session.svelte'
  import type { PlayerItem } from '../player/catalog'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import type { BookEntry } from './list'
  import { chantingOf, linesOf } from './chant'
  import { loadChapter, loadIndex } from './load'
  import { keepPlaceIn } from './place'
  import type { BookIndex, PackedChapter } from './types'
  import { writeLine } from './write'

  let { book, division, chapter, verse }: { book: BookEntry; division: string; chapter: string; verse?: string } = $props()

  let index = $state.raw<BookIndex>()
  let blocks = $state.raw<PackedChapter>()
  /** What can be heard here. Missing until that is known. */
  let chanting = $state.raw<{ block: number; item: PlayerItem }[]>()
  let problem = $state<'' | 'missing' | 'offline'>('')

  const every = $derived(index?.divisions.flatMap((part) => part.chapters.map((entry) => ({ part, entry }))) ?? [])
  const at = $derived(every.findIndex(({ part, entry }) => part.id === division && entry.id === chapter))
  const here = $derived(every[at])
  const bookLanguage = $derived(index?.language ?? 'sa')

  const session = playerSession()
  const { player } = session
  const items = $derived(chanting?.map(({ item }) => item) ?? [])
  const heardAt = $derived(new Map(chanting?.map(({ block }, i) => [block, i])))
  /** The block being chanted, if the player is in this chapter. */
  const now = $derived(player.active ? chanting?.find(({ item }) => item.verse.id === player.item?.verse.id)?.block : undefined)
  const play = (from = 0) => session.startChapter(items, from)

  /** The page follows the chanting, unless the reader has gone elsewhere in the chapter. */
  let followed: number | undefined
  $effect(() => {
    if (now === undefined || now === followed) return
    const before = followed === undefined ? undefined : document.getElementById(`block-${followed}`)?.getBoundingClientRect()
    const watching = !before || (before.bottom > 0 && before.top < innerHeight)
    followed = now
    if (watching) document.getElementById(`block-${now}`)?.scrollIntoView({ block: 'nearest' })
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
      const { part, entry } = here!
      // Without a connection the chapter can still be read.
      chantingOf({ book: book.id, title: book.title, divisions: index.divisions.length, division, chapter, section: `${book.title}, ${part.title} ${entry.id}` }, blocks)
        .then((found) => (chanting = found), () => (chanting = []))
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

<svelte:window onscroll={noteScroll} onkeydown={(event) => now !== undefined && playerKeys(event, player, () => play())} />

{#snippet turn()}
  <nav aria-label="Chapters">
    {#if every[at - 1]}{const { part, entry } = $derived(every[at - 1]!)}<a href="#/book/{book.id}/{part.id}/{entry.id}">← {part.id === division ? `Chapter ${entry.id}` : `${part.title} ${entry.id}`}</a>{:else}<span></span>{/if}
    {#if every[at + 1]}{const { part, entry } = $derived(every[at + 1]!)}<a href="#/book/{book.id}/{part.id}/{entry.id}">{part.id === division ? `Chapter ${entry.id}` : `${part.title} ${entry.id}`} →</a>{:else}<span></span>{/if}
  </nav>
{/snippet}

<p class="book"><a href="#/book/{book.id}">{book.title}</a></p>
<h1>{here ? `${here.part.title} ${here.entry.id}` : book.title}</h1>

{#if problem === 'missing'}
  <p>This chapter is not in the book. <a href="#/book/{book.id}">See all chapters</a>.</p>
{:else if problem === 'offline'}
  <p role="alert">This chapter is not saved on this device, and it could not be loaded. <button type="button" onclick={open}>Try again</button></p>
{:else if !blocks || !here}
  <p role="status">Loading the chapter</p>
{:else}
  {#if here.entry.title}<p class="title" lang="sa">{here.entry.title}</p>{/if}
  {#if here.entry.detailed}<p><a href="#/read/{here.entry.detailed}-1">Read this chapter with word breaks and meanings</a></p>{/if}
  {#if here.entry.note}<p class="note">{here.entry.note}</p>{/if}
  {#if items.length}
    <section class="chanting" aria-label="Chanting">
      {#if now !== undefined || !player.active}
        <Controls {player} label="Play this chapter" onstart={() => play()} />
      {:else}
        <button type="button" onclick={() => play()}>Play this chapter</button>
      {/if}
      {#if now !== undefined && player.state === 'failed'}<p role="status">The sound could not be loaded. Check your connection.</p>{/if}
      <p>Unreviewed. A computer voice made this chanting, and no person has checked it yet.</p>
    </section>
  {/if}
  <div class="tools"><ScriptButton /><DisplayButton /></div>

  <div class="text">
    {#each blocks as block, i (i)}
      {const language = $derived(block.language ?? bookLanguage)}
      {const sanskrit = $derived(language === 'sa')}
      <div class={{ block: true, prose: block.prose, now: now === i }} id="block-{i}" style:--lines={block.lines.length}>
        {#if block.kind}<p class="speaker" lang="en">{block.kind}</p>{/if}
        {#if block.speaker}<p class="speaker" lang={language}>{writeLine(block.speaker, language, settings.script)}</p>{/if}
        {#each block.lines as line, l (l)}
{#if sanskrit}
            <SanskritLine line={linesOf(block)[l]!} view="printed" metre={block.prose ? 'prose' : metreOf(line)} end={l === block.lines.length - 1 ? '॥' : '।'} />
          {:else}
            <p class="plain" lang={language}>{writeLine(line, language, settings.script)}</p>
          {/if}
        {/each}
        {#if block.meaning}<p class="meaning">{block.meaning} <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a></p>{/if}
        {#if heardAt.has(i)}
          <button type="button" class="number" onclick={() => play(heardAt.get(i))}>
            {#if block.number}<span><span class="sr-only">Play from verse{' '}</span>{block.number}</span>{:else}<span class="sr-only">Play from here</span>{/if}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z" /></svg>
          </button>
        {:else if block.number}<span class="number"><span class="sr-only">Verse{' '}</span>{block.number}</span>{/if}
      </div>
    {/each}
  </div>
  {@render turn()}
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
  button.number { left: -0.25rem; top: 0.6rem; display: grid; justify-items: center; align-content: center; min-width: 2.75rem; min-height: 2.75rem; padding: 0; border: 0; background: none; cursor: pointer; }
  button.number svg { width: 1rem; height: 1rem; fill: var(--accent); }
  .chanting { display: grid; justify-items: start; gap: 0.5rem; margin: 1rem 0; }
  .chanting p { margin: 0; color: var(--muted); }
  .chanting > button { min-height: 3.25rem; padding: 0 1.25rem; border: 1px solid var(--accent); border-radius: 1.65rem; background: none; cursor: pointer; }
  .plain { max-width: none; margin: 0 0 0.35em; font-size: calc(1.45rem * var(--scale)); line-height: 1.95; }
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
  @media print { .tools, .chanting, button.number svg, nav { display: none; } }
</style>
