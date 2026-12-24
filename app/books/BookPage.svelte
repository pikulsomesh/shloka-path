<script lang="ts">
  import '../progress/buttons.css'
  import { hasAbout } from '../about/about'
  import { onMount } from 'svelte'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { textLanguages } from '../lib/text-language'
  import { detailedAt } from './detailed'
  import type { BookEntry } from './list'
  import Keep from './Keep.svelte'
  import { loadIndex } from './load'
  import ShareLink from '../share/ShareLink.svelte'
  import { chapterName } from './names'
  import { placeIn } from './place'
  import type { BookIndex, IndexedChapter } from './types'
  import { sayAbout, sayName, sayNote } from './words'
  import { language, t } from '../lib/labels'

  let { book, opened }: { book: BookEntry; opened?: string } = $props()

  let index = $state.raw<BookIndex>()
  let failed = $state(false)
  /** Goes up when something is saved or removed, so that every part of the page looks again. */
  let changes = $state(0)
  /** The parts whose lists are open. A long book has thousands of chapters, so a closed list is not drawn. */
  let shown = $state<Record<string, boolean>>({})

  /** One part of the book when this page is for that part alone. */
  const divisions = $derived(index?.divisions.filter(({ id }) => !book.division || id === book.division) ?? [])
  const place = $derived(placeIn(book.id, book.division)?.split('/'))
  const last = $derived.by(() => {
    const division = divisions.find(({ id }) => id === place?.[0])
    const chapter = division?.chapters.find(({ id }) => id === place?.[1])
    return division && chapter && { division, chapter }
  })
  const first = $derived(divisions[0])
  const verses = $derived(divisions.flatMap(({ chapters }) => chapters).reduce((sum, chapter) => sum + chapter.verses, 0))
  const missing = $derived(divisions.flatMap(({ chapters }) => chapters).filter(({ note }) => note).length)

  async function open() {
    failed = false
    try {
      index = await loadIndex(book.id)
      const start = divisions.length === 1 ? divisions[0]!.id : (opened ?? last?.division.id)
      if (start) shown[start] = true
    } catch {
      failed = true
    }
  }
  onMount(open)

  /** The chapters of a division under the smaller books they belong to, or all in one list where the book names none. */
  function sections(chapters: IndexedChapter[]) {
    const out: { name?: string; chapters: IndexedChapter[] }[] = []
    for (const chapter of chapters) {
      if (!out.length || chapter.section) out.push({ name: chapter.section, chapters: [] })
      out.at(-1)!.chapters.push(chapter)
    }
    return out
  }

  /** Verses added up for a division, such as "82 chapters". */
  const count = (n: number) => (n === 1 ? t('1 chapter') : t`${n} chapters`)
</script>

{#if book.division}<p class="back"><a href="#/book/{book.id}">{index ? sayName(index.title) : 'The whole book'}</a></p>{/if}
<h1>{sayName(book.title)}</h1>
<LanguageTag language={book.language} />
<p>{t(book.about)}{language() === 'en' ? '.' : '।'}</p>
{#if hasAbout(book.id)}<p><a class="go" href="#/about/{book.id}">The story behind this text</a></p>{/if}

{#if failed}
  <p role="alert">The book could not be loaded. Check your connection. <button type="button" onclick={open}>Try again</button></p>
{:else if !index}
  <p role="status">Loading the list of chapters</p>
{:else}
  <p class="start">
    {#if last}
      <a class="filled" href="#/book/{book.id}/{place!.join('/')}">Continue: {chapterName(last.chapter, last.division)}</a>
    {:else if first}
      <a class="filled" href="#/book/{book.id}/{first.id}/{first.chapters[0]!.id}">Start reading</a>
    {/if}
    <a class="progress-button" href="#/download/{book.id}{book.division ? `/${book.division}` : ''}">Download</a>
    <ShareLink label="Share this book" name={sayName(book.title)} hash="#/book/{book.id}{book.division ? `/${book.division}` : ''}" />
  </p>
  <p class="quiet">{#if book.chapters > 1}{count(book.chapters)},{' '}{/if}{verses.toLocaleString('en')} verses. {index.state ? sayAbout(index.state) : (index.meanings ? 'Every verse has a meaning in English. Word breaks are still to come, except where a chapter says otherwise.' : `The ${t(textLanguages[book.language])} text only: word breaks and meanings are still to come, except where a chapter says otherwise.`)}</p>

  {#each book.chapters > 1 ? divisions : [] as division (division.id)}
    <details bind:open={shown[division.id]}>
      <summary><h2>{sayName(division.title)}</h2> <span>{count(division.chapters.length)}</span></summary>
      {#if shown[division.id]}
      {#if division.note}<p class="quiet">{sayNote(division.note)}</p>{/if}
      {#each sections(division.chapters) as { name, chapters } (chapters[0]!.id)}
      {#if name}<h3>{sayName(name)}</h3>{/if}
      <ol class={{ numbers: chapters.every((chapter) => !chapter.name && !chapter.title && !detailedAt(chapter) && !chapter.meanings) }}>
        {#each chapters as chapter (chapter.id)}
          <li>
            <a href="#/book/{book.id}/{division.id}/{chapter.id}" aria-current={last?.chapter === chapter ? 'true' : undefined}>
              {#if chapter.name}<span>{sayName(chapter.name)}</span>{:else}<span class="n">{chapter.id}</span>{/if}{#if chapter.title}<span lang={book.language === 'sa' ? 'sa' : undefined}>{sayName(chapter.title)}</span>{/if}
              {#if detailedAt(chapter) || chapter.meanings}<span class="tag">{chapter.detailedPart ? `Word breaks: ${t(chapter.detailedPart)}` : 'With meanings'}</span>{/if}
              {#if chapter.note}<span class="tag">Note</span>{/if}
            </a>
          </li>
        {/each}
      </ol>
      {/each}
      {#if !book.division && divisions.length > 1}<Keep book={book.id} division={division.id} bytes={division.bytes} bind:changes />{/if}
      {/if}
    </details>
  {/each}

  <h2>Read without a connection</h2>
  <p>{book.chapters > 1 ? 'Every chapter you open is kept, with the ones around it.' : 'It is kept once you have opened it.'}{#if !book.division && divisions.length > 1}{' '}To keep one part, open it above.{/if}</p>
  <Keep book={book.id} division={book.division} bytes={book.bytes} bind:changes />

  <h2>About this text</h2>
  <p>{sayAbout(index.edition)}</p>
  {#if index.gaps.length > 0}
    <ul class="gaps">{#each index.gaps as gap (gap)}<li>{sayAbout(gap)}</li>{/each}</ul>
  {/if}
  {#if missing > 0}<p>Chapters marked “Note” say at the top what to know about them.</p>{/if}
  <p>Source: {sayAbout(index.source)}. Licence: {sayAbout(index.licence)}.</p>
{/if}

<style>
  .back { margin: 0; }
  .quiet { color: var(--muted); }
  .start { margin: 1rem 0; }
  details { border-top: 1px solid var(--line); }
  summary { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; min-height: 2.75rem; padding: 0.5rem 0; cursor: pointer; }
  summary h2 { margin: 0; font-size: 1.15rem; }
  summary span { color: var(--muted); white-space: nowrap; }
  h3 { margin: 1rem 0 0.25rem; font-size: 1rem; }
  ol { list-style: none; margin: 0 0 1rem; padding: 0; columns: 20rem 2; column-gap: 2rem; }
  li { break-inside: avoid; }
  ol.numbers { display: grid; grid-template-columns: repeat(auto-fill, minmax(3.25rem, 1fr)); columns: auto; }
  .numbers li:has(.tag) { grid-column: span 2; }
  .numbers a { justify-content: center; }
  .numbers .n { min-width: 0; }
  ol a { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.6rem; padding: 0.55rem 0; line-height: 1.6rem; }
  ol a[aria-current] { font-weight: 700; }
  .n { min-width: 2.25rem; font-variant-numeric: tabular-nums; }
  .tag { padding: 0 0.5rem; border-radius: 1rem; background: var(--accent-wash); font-size: 0.8rem; }
  .gaps { padding-left: 1.25rem; }
</style>
