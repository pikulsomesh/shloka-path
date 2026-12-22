<script lang="ts">
  import { findText } from '../lib/text'
  import { noteBook } from '../library/opened.svelte'
  import { books } from './list'
  import { sayName } from './words'
  import { t } from '../lib/labels'

  /** A book id, or a book id with a division, a chapter and perhaps a verse number. */
  let { rest }: { rest: string[] } = $props()
  /** A part that is offered by itself, when its own page is asked for. */
  const alone = $derived(books.find(({ id, division }) => id === rest[0] && division !== undefined && division === rest[1]))
  const book = $derived(books.find(({ id, division }) => id === rest[0] && !division))
  $effect(() => {
    // A long book that has become a text keeps its old address.
    if (!book && findText(rest[0])) location.replace(`#/read/text/${rest[0]}`)
    const open = alone ?? book
    if (open) noteBook(`book/${open.id}${open.division ? `/${open.division}` : ''}`)
  })
</script>

{#if !book}
  <h1>Long books</h1>
  <ul>
    {#each books as { title, about, href } (href)}<li class="opens"><a {href}>{sayName(title)}</a> <span>{t(about)}</span></li>{/each}
  </ul>
{:else if rest[2]}
  {#await import('./ChapterPage.svelte') then { default: ChapterPage }}
    {#key rest.slice(0, 3).join('/')}<ChapterPage {book} division={rest[1]!} chapter={rest[2]} verse={rest[3]} />{/key}
  {:catch}<p role="alert">This page could not be loaded. Check your connection and try again.</p>{/await}
{:else}
  {#await import('./BookPage.svelte') then { default: BookPage }}
    {#key (alone ?? book).href}<BookPage book={alone ?? book} opened={rest[1]} />{/key}
  {:catch}<p role="alert">This page could not be loaded. Check your connection and try again.</p>{/await}
{/if}

<style>
  ul { list-style: none; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.75rem; }
  a { line-height: 2.75rem; }
  span { color: var(--muted); }
</style>
