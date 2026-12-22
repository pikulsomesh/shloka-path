<script lang="ts">
  import Booklet from '../booklet/Booklet.svelte'
  import { books } from '../books/list'

  /** The id of a text or of a long book, and for a long book perhaps a part and a chapter. */
  let { rest }: { rest: string[] } = $props()
  const book = $derived(books.find(({ id, division }) => id === rest[0] && !division))
</script>

{#if book}
  {#await import('./DownloadBook.svelte') then { default: DownloadBook }}
    {#key rest.join('/')}<DownloadBook {book} division={rest[1]} chapter={rest[2]} />{/key}
  {:catch}<p role="alert">This page could not be loaded. Check your connection and try again.</p>{/await}
{:else}
  <Booklet {rest} />
{/if}
