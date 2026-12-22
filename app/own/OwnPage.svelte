<script lang="ts">
  let { rest }: { rest: string[] } = $props()
</script>

<h1>Your own verses</h1>
{#await import('./OwnVerses.svelte')}
  <p>Opening…</p>
{:then { default: OwnVerses }}
  <OwnVerses open={rest[0]} />
{:catch}
  <p role="alert">This page could not be opened. Connect to the internet and load the app again.</p>
{/await}
