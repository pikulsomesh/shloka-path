<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import type { PlayerItem } from '../player/catalog'
  import AboutSound from './AboutSound.svelte'
  import { isMade } from './lines'

  /** Says whose voice a verse is in, and whether a person has checked it. */
  let { item }: { item: PlayerItem } = $props()
</script>

{#if item.voice}
  <p>In the voice “{item.voice}”, recorded on this device.</p>
{:else if isMade(item)}
  <p><a class="unreviewed" href="#/help/unreviewed">Unreviewed</a> A computer voice on this device makes this chanting. No person has checked it.</p>
{:else if item.verse.audioReview !== 'approved'}
  <p><a class="unreviewed" href="#/help/unreviewed">Unreviewed</a> A computer voice made this chanting, and no person has checked it yet.</p>
{/if}
{#if settings.details === 'on' && !item.voice}<AboutSound {item} />{/if}

<style>
  p { margin: 0; color: var(--muted); }
</style>
