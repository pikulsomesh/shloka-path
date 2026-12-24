<script lang="ts">
  import { install } from './install.svelte'
</script>

<!-- On Home, for whoever reads in a browser. Filled, so that it is plainly a button. -->
{#if !install.installed}
  <p>
    {#if install.canAsk}
      <button class="filled" type="button" onclick={() => install.ask()}>{@render words()}</button>
    {:else}
      <a class="filled" href="#/help/install">{@render words()}</a>
    {/if}
  </p>
{/if}

{#snippet words()}
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" /></svg>
  Install the app
{/snippet}

<style>
  p { margin: 1.25rem 0; text-align: center; }
  .filled { display: inline-flex; align-items: center; gap: 0.6rem; }
  svg { flex: none; width: 1.25rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
</style>
