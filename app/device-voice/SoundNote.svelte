<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import type { PlayerItem } from '../player/catalog'
  import AboutSound from './AboutSound.svelte'
  import { isMade } from './lines'

  /** Says whose voice a verse is in. */
  let { item }: { item: PlayerItem } = $props()
</script>

{#if item.voice}
  <p>In the voice “{item.voice}”, recorded on this device.</p>
{:else}
  <p>{isMade(item) ? 'Chanted by a computer voice on this device.' : 'Chanted by a computer voice.'}</p>
{/if}
{#if settings.details === 'on' && !item.voice}<AboutSound {item} />{/if}

<style>
  p { margin: 0; color: var(--muted); }
</style>
