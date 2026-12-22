<script lang="ts">
  import type { Verse } from '../../content/types'
  import { playerSession } from '../player/session.svelte'
  import { offerVoice } from '../device-voice/offer'
  import { couldBeMade, recordedVerse } from '../player/source'

  /** Plays one verse where it stands on Read, while its words light up. A verse with no recording asks whether this device should make one. */
  let { verse }: { verse: Verse } = $props()

  const { player } = playerSession()
  /** The page of a single verse has the full player already. */
  const item = $derived(location.hash.startsWith('#/verse') ? undefined : recordedVerse(verse.id))
  const could = $derived(location.hash.startsWith('#/verse') ? undefined : couldBeMade(verse.id))
  const label = $derived((item?.verse ?? could)?.label)
  const mine = $derived(player.active && player.item?.verse.id === verse.id)
  const playing = $derived(mine && player.state === 'playing')

  function tap() {
    if (mine) player.toggle()
    else if (item) player.start([item])
    else offerVoice(verse.id)
  }
</script>

{#if label}
  <button type="button" onclick={tap} aria-label="{playing ? 'Pause' : 'Play'} {label}">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {#if playing}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M7 4.5v15L20 12z" />{/if}
    </svg>
  </button>
{/if}

<style>
  button { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; margin: -0.75rem 0; padding: 0; border: 0; background: none; color: var(--accent); cursor: pointer; }
  svg { width: 1.35rem; height: 1.35rem; fill: currentColor; }
</style>
