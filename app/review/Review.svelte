<script lang="ts">
  // Both pages need every text and meaning, so nothing is fetched until one of them opens.
  let { rest }: { rest: string[] } = $props()
  const load = () => Promise.all([rest[0] === 'check' ? import('./CheckPage.svelte') : import('./Desk.svelte'), import('./content').then(({ loadContent }) => loadContent())])
  const checking = $derived(rest[0] === 'check')
</script>

{#key checking}
  {#await load()}
    <p>Loading…</p>
  {:then [{ default: Page }, content]}
    {#key checking ? rest[1] : ''}<Page {rest} {content} />{/key}
  {:catch}
    <p>This page could not be loaded. Check your connection, then open the link again.</p>
  {/await}
{/key}
