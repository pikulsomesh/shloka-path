<script lang="ts">
  /** What was chosen, for the page itself. */
  let { rest }: { rest: string[] } = $props()
</script>

<h1>Library</h1>
<!-- Only this page needs the filters, so they are loaded with it. -->
{#await import('./LibraryPage.svelte') then { default: LibraryPage }}
  <LibraryPage {rest} />
{:catch}<p role="alert">This page could not be loaded. Check your connection and try again.</p>{/await}
