<script lang="ts">
  import { settings, show } from '../lib/settings.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import type { Item } from './item'

  let { item }: { item: Item } = $props()
</script>

{#if item.line}
  <SanskritLine line={item.line} view={settings.view === 'printed' ? 'printed' : 'easy'} metre={item.verse.metre} />
{:else}
  <p class="name" data-script={settings.script} lang={settings.script === 'roman' ? 'sa-Latn' : 'sa'}>{show(item.roman)}</p>
{/if}

<style>
  .name { margin: 0 0 0.35em; font: calc(var(--line-size, 1.45rem) * 1.3 * var(--scale)) / 1.6 var(--script, var(--verse)); overflow-wrap: anywhere; }
  .name[data-script='devanagari'] { font-family: var(--deva); }
</style>
