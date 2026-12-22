<script lang="ts">
  /** Nothing follows this page's address. */
  let {}: { rest: string[] } = $props()
</script>

<h1>Your birth star</h1>
{#await import('./BirthStar.svelte')}
  <p>Opening…</p>
{:then { default: BirthStar }}
  <BirthStar />
{:catch}
  <p role="alert">This page could not be opened. Connect to the internet and load the app again.</p>
{/await}
