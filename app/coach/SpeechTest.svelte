<script lang="ts">
  const {}: { rest: string[] } = $props()
  // The page is only fetched when someone opens it.
  let page = $state(import('./Trial.svelte'))
</script>

{#await page}
  <h1>Speech checking trial</h1>
  <p>Opening…</p>
{:then { default: Trial }}
  <Trial />
{:catch}
  <h1>Speech checking trial</h1>
  <p>This page could not be opened. Check the connection.</p>
  <button onclick={() => location.reload()}>Try again</button>
{/await}
