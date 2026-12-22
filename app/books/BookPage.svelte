<script lang="ts">
  import { onMount } from 'svelte'
  import { LANGUAGES } from './languages'
  import type { BookEntry } from './list'
  import { loadIndex, removeBook, savedPart, saveBook } from './load'
  import { placeIn } from './place'
  import type { BookIndex } from './types'

  let { book, opened }: { book: BookEntry; opened?: string } = $props()

  let index = $state.raw<BookIndex>()
  let failed = $state(false)
  let saved = $state<number>()
  let saving = $state(false)
  let message = $state('')

  const place = $derived(placeIn(book.id)?.split('/'))
  const last = $derived.by(() => {
    const division = index?.divisions.find(({ id }) => id === place?.[0])
    const chapter = division?.chapters.find(({ id }) => id === place?.[1])
    return division && chapter && { division, chapter }
  })
  const first = $derived(index?.divisions[0])
  const verses = $derived(index?.divisions.flatMap(({ chapters }) => chapters).reduce((sum, chapter) => sum + chapter.verses, 0) ?? 0)
  const missing = $derived(index?.divisions.flatMap(({ chapters }) => chapters).filter(({ note }) => note).length ?? 0)
  const megabytes = $derived(Math.max(1, Math.round(book.bytes / 1e6)))

  async function open() {
    failed = false
    try {
      index = await loadIndex(book.id)
      saved = await savedPart(book.id)
    } catch {
      failed = true
    }
  }
  /** On the first visit the app itself is still being saved, and nothing can be kept until that is done. */
  const look = () => void savedPart(book.id).then((part) => (saved = part))
  onMount(() => {
    void open()
    navigator.serviceWorker?.addEventListener('controllerchange', look)
    return () => navigator.serviceWorker?.removeEventListener('controllerchange', look)
  })

  async function save() {
    saving = true
    message = ''
    try {
      await saveBook(book.id, (part) => (message = `Saving: ${Math.round(part * 100)}%`))
      saved = await savedPart(book.id)
      message = saved === 1 ? 'The whole book is saved on this device.' : 'Some of it could not be saved. The device may be short of space.'
    } catch {
      saved = await savedPart(book.id)
      message = 'Saving stopped. Check your connection and try again. What was saved is kept.'
    }
    saving = false
  }

  async function remove() {
    await removeBook(book.id)
    saved = await savedPart(book.id)
    message = 'Removed from this device.'
  }

  /** Verses added up for a division, such as "82 chapters". */
  const count = (n: number) => (n === 1 ? '1 chapter' : `${n} chapters`)
</script>

<h1>{book.title}</h1>
{#if book.language !== 'sa'}<p class="language">{LANGUAGES[book.language]}</p>{/if}
<p>{book.about}.</p>

{#if failed}
  <p role="alert">The book could not be loaded. Check your connection. <button type="button" onclick={open}>Try again</button></p>
{:else if !index}
  <p role="status">Loading the list of chapters</p>
{:else}
  <p class="start">
    {#if last}
      <a class="filled" href="#/book/{book.id}/{place!.join('/')}">Continue: {last.division.title} {last.chapter.id}</a>
    {:else if first}
      <a class="filled" href="#/book/{book.id}/{first.id}/{first.chapters[0]!.id}">Start reading</a>
    {/if}
  </p>
  <p class="quiet">{count(book.chapters)}, {verses.toLocaleString('en')} verses. {index.state ?? `The ${LANGUAGES[book.language]} text only: word breaks and meanings are still to come, except where a chapter says otherwise. No person has checked the text yet.`}</p>

  {#each index.divisions as division (division.id)}
    <details open={division.id === (opened ?? last?.division.id) || index.divisions.length === 1}>
      <summary><h2>{division.title}</h2> <span>{count(division.chapters.length)}</span></summary>
      {#if division.note}<p class="quiet">{division.note}</p>{/if}
      <ol>
        {#each division.chapters as chapter (chapter.id)}
          <li>
            <a href="#/book/{book.id}/{division.id}/{chapter.id}" aria-current={last?.chapter === chapter ? 'true' : undefined}>
              <span class="n">{chapter.id}</span>{#if chapter.title}<span lang={book.language === 'sa' ? 'sa' : 'en'}>{chapter.title}</span>{/if}
              {#if chapter.detailed}<span class="tag">With meanings</span>{/if}
              {#if chapter.note}<span class="tag">Incomplete</span>{/if}
            </a>
          </li>
        {/each}
      </ol>
    </details>
  {/each}

  <h2>Read without a connection</h2>
  {#if saved === undefined}
    <p>Chapters can be kept here once the app itself is saved on this device. That happens by itself on most devices, and takes a moment on the first visit.</p>
  {:else if saved === 1}
    <p>The whole book is saved on this device. <button type="button" onclick={remove}>Remove it</button></p>
  {:else}
    <p>Every chapter you open is kept, with the ones around it. You can also save the whole book, which is about {megabytes} MB on the device.</p>
    <p><button type="button" onclick={save} disabled={saving}>Save the whole book</button></p>
  {/if}
  <p role="status">{message}</p>

  <h2>About this text</h2>
  <p>{index.edition}</p>
  {#if index.gaps.length > 0}
    <ul class="gaps">{#each index.gaps as gap (gap)}<li>{gap}</li>{/each}</ul>
  {/if}
  {#if missing > 0}<p>Chapters marked “Incomplete” say at the top what is missing.</p>{/if}
  <p>Source: {index.source}. Licence: {index.licence}.</p>
{/if}

<style>
  .language { display: inline-block; margin: 0; padding: 0.1rem 0.6rem; border-radius: 1rem; background: var(--accent-wash); }
  .quiet { color: var(--muted); }
  .start { margin: 1rem 0; }
  details { border-top: 1px solid var(--line); }
  summary { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; min-height: 2.75rem; padding: 0.5rem 0; cursor: pointer; }
  summary h2 { margin: 0; font-size: 1.15rem; }
  summary span { color: var(--muted); white-space: nowrap; }
  ol { list-style: none; margin: 0 0 1rem; padding: 0; columns: 20rem 2; column-gap: 2rem; }
  li { break-inside: avoid; }
  ol a { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.6rem; padding: 0.55rem 0; line-height: 1.6rem; }
  ol a[aria-current] { font-weight: 700; }
  .n { min-width: 2.25rem; font-variant-numeric: tabular-nums; }
  .tag { padding: 0 0.5rem; border-radius: 1rem; background: var(--accent-wash); font-size: 0.8rem; }
  .gaps { padding-left: 1.25rem; }
</style>
